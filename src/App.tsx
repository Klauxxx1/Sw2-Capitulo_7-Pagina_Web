import { useState, useEffect, useRef, FormEvent } from 'react';
import { LogIn, UserPlus, Play, Sparkles, Menu, X, Check, ArrowRight, MessageSquare, Flame, BarChart2, Star, Target, Send, ShieldAlert } from 'lucide-react';
import emailjs from '@emailjs/browser';
import BoomerangVideoBg from './BoomerangVideoBg';

const BG_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_131941_d136af49-e243-493a-be14-6ff3f24e09e6.mp4';

// Configuración del Bot de Soporte de Votación
const VOTOCHAIN_AI_BOT = {
  id: 'votochain-ai',
  name: 'VotoChain AI Assistant',
  role: 'Soporte Técnico y Consultoría Electoral',
  avatar: '🗳️',
  initialGreeting: '¡Hola! Soy VotoChain AI Assistant, consultor técnico de la solución de votación electrónica con Blockchain y Validación Biométrica de la Corte Electoral de la UAGRM (Grupo 18). ¿Qué dudas técnicas o de arquitectura deseas consultar hoy?',
  presets: [
    '¿Cómo funciona la validación biométrica?',
    '¿Qué rol tiene Blockchain en la votación?',
    'Explicar la consolidación paritaria 50/50',
    '¿Cómo previene el fraude electoral?'
  ]
};

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Custom interactive overlay states
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'coach'; text: string; time: string }>>([
    { sender: 'coach', text: VOTOCHAIN_AI_BOT.initialGreeting, time: 'Ahora' }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Local storage based simple habit tracker
  const [habits, setHabits] = useState<Array<{ id: number; text: string; completed: boolean }>>([
    { id: 1, text: '20 minutos de lectura profunda', completed: false },
    { id: 2, text: 'Planificar el día anterior', completed: true },
    { id: 3, text: 'Establecer 1 hora sólida de "Foco Profundo"', completed: false },
    { id: 4, text: 'Consumo consciente (móvil apagado tras cenar)', completed: false }
  ]);

  // Contact Form and Toast states
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'success' | 'fallback_success' | 'error'>('idle');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  useEffect(() => {
    if (menuOpen || simulatorOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen, simulatorOpen]);

  // Scroll active chat messages to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, isTyping]);

  // Submit chat message to Gemini API
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user' as const, text: textToSend, time: userTime };
    const updatedMsgs = [...chatMessages, userMsg];
    
    setChatMessages(updatedMsgs);
    setUserInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: updatedMsgs.map(m => ({
            sender: m.sender,
            text: m.text
          }))
        })
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const data = await response.json();
      setChatMessages(prev => [...prev, {
        sender: 'coach' as const,
        text: data.text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (error) {
      console.error('Error calling Coach Virtual AI:', error);
      
      // Fallback response which supports the contact / mail inquiry directly
      let fallbackReply = 'Hola. Por el momento tengo una leve dificultad para enlazar con mi base de conocimientos de VotoChain. ¿Deseas consultar sobre la validación biométrica facial, el registro inmutable en Blockchain o la consolidación paritaria?';
      const lowercaseText = textToSend.toLowerCase();
      
      if (lowercaseText.includes('contacto') || lowercaseText.includes('correo') || lowercaseText.includes('mail') || lowercaseText.includes('escribir') || lowercaseText.includes('comentario')) {
        fallbackReply = 'Puedes contactar directamente con el director técnico del proyecto, Klaus Parada, escribiendo al correo: "klausparada056@gmail.com". También puedes utilizar el formulario seguro de mensajes al fondo de nuestro portal web.';
      } else if (lowercaseText.includes('biometria') || lowercaseText.includes('facial') || lowercaseText.includes('rostro') || lowercaseText.includes('validacion')) {
        fallbackReply = 'La validación biométrica facial realiza una captura en vivo y la contrasta contra la fotografía del carnet de identidad utilizando redes neuronales SSD MobileNet V1 y ResNet-34 con un umbral de distancia euclidiana < 0.6.';
      } else if (lowercaseText.includes('blockchain') || lowercaseText.includes('contrato') || lowercaseText.includes('smart')) {
        fallbackReply = 'Blockchain se utiliza como núcleo de persistencia inmutable para registrar cada sufragio como una transacción única mediante Smart Contracts. Ningún voto se almacena en bases de datos tradicionales.';
      }
      
      setChatMessages(prev => [...prev, {
        sender: 'coach' as const,
        text: fallbackReply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Toggle habit checkbox
  const toggleHabit = (id: number) => {
    setHabits(habits.map(h => h.id === id ? { ...h, completed: !h.completed } : h));
  };

  // Add custom habit
  const [newHabitText, setNewHabitText] = useState('');
  const addHabit = (e: FormEvent) => {
    e.preventDefault();
    if (!newHabitText.trim()) return;
    setHabits([...habits, { id: Date.now(), text: newHabitText, completed: false }]);
    setNewHabitText('');
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;

    setEmailSending(true);
    setEmailStatus('idle');

    // Retrieve dynamically from Vite client-side environment variables
    const serviceID = (import.meta as any).env.VITE_EMAILJS_SERVICE_ID;
    const templateID = (import.meta as any).env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = (import.meta as any).env.VITE_EMAILJS_PUBLIC_KEY;

    if (serviceID && templateID && publicKey) {
      try {
        await emailjs.send(
          serviceID,
          templateID,
          {
            from_name: contactName,
            reply_to: contactEmail,
            message: contactMessage,
            to_email: 'klausparada056@gmail.com',
            to_name: 'Klaus Parada',
          },
          publicKey
        );
        setEmailStatus('success');
      } catch (error) {
        console.error('Error with EmailJS dispatch:', error);
        setEmailStatus('error');
      }
    } else {
      // Graceful fallback during development / local testing
      setEmailStatus('fallback_success');
    }

    setContactSubmitted(true);
    setEmailSending(false);
  };

  const navLinks = [
    { href: '#solucion', label: 'La Solución' },
    { href: '#how', label: 'Flujo de Votación' },
    { href: '#contact', label: 'Soporte y Contacto' },
  ];

  return (
    <section className="relative w-full min-h-screen text-[#1f2a1d]">
      {/* High-Tech Animated Mesh and Grid Background */}
      <div className="fixed inset-0 bg-[#070b13] -z-20 overflow-hidden">
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35" />
        {/* Glowing blue/cyan/red blur blobs */}
        <div className="absolute -top-[10%] left-[10%] w-[40rem] h-[40rem] bg-blue-600/15 rounded-full filter blur-[100px] animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute -top-[15%] right-[10%] w-[35rem] h-[35rem] bg-red-600/5 rounded-full filter blur-[100px] animate-pulse" style={{ animationDuration: '12s', animationDelay: '2s' }} />
        <div className="absolute top-[30%] left-[50%] -translate-x-1/2 w-[50rem] h-[30rem] bg-cyan-500/10 rounded-full filter blur-[120px] animate-pulse" style={{ animationDuration: '10s', animationDelay: '1s' }} />
      </div>

      {/* Hero Viewport Folding Container */}
      <div className="relative w-full min-h-screen lg:h-screen flex flex-col justify-between overflow-hidden pb-10">

      {/* Primary Navigation */}
      <nav className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 sm:px-6 md:px-10 py-4 sm:py-6">
        <div className="flex items-center gap-2 text-white">
          <span className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>VotoChain</span>
            <sup className="text-[10px] sm:text-xs font-semibold text-cyan-400 bg-cyan-950/40 px-1.5 py-0.5 rounded-full border border-cyan-800/30">CEU</sup>
          </span>
        </div>

        {/* Desktop Links Pill */}
        <div className="hidden lg:flex items-center gap-1 bg-[#1e293b]/70 backdrop-blur-md rounded-full px-6 py-1.5 shadow-sm border border-slate-700/60">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm px-4 py-2 font-medium text-slate-300 hover:text-white transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Secondary Navigation Actions */}
        <div className="flex items-center gap-3 sm:gap-6 text-[#2d3a2a]">
          
          {/* Mobile Menu Trigger */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden relative flex items-center justify-center w-10 h-10 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-[#1f2a1d] transition-all duration-300 hover:bg-white/95 cursor-pointer"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <Menu
              className={`w-5 h-5 absolute transition-all duration-300 ${
                menuOpen ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'
              }`}
            />
            <X
              className={`w-5 h-5 absolute transition-all duration-300 ${
                menuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'
              }`}
            />
          </button>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      <div
        className={`lg:hidden fixed inset-0 z-20 transition-opacity duration-300 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMenuOpen(false)}
      >
        <div className="absolute inset-0 bg-[#1f2a1d]/40 backdrop-blur-sm" />
      </div>

      {/* Mobile menu drawer */}
      <div
        className={`lg:hidden fixed top-0 right-0 bottom-0 z-20 w-[85%] max-w-sm bg-white/95 backdrop-blur-xl shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full pt-24 px-8 pb-8">
          <div className="flex flex-col gap-1">
            {navLinks.map((link, i) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`text-2xl font-semibold text-[#1f2a1d] py-4 border-b border-[#1f2a1d]/10 transition-all duration-500 ${
                  menuOpen ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
                }`}
                style={{ transitionDelay: menuOpen ? `${150 + i * 70}ms` : '0ms' }}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div
            className={`mt-8 flex flex-col gap-4 transition-all duration-500 ${
              menuOpen ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
            }`}
            style={{ transitionDelay: menuOpen ? '400ms' : '0ms' }}
          >
            <button 
              onClick={() => { setMenuOpen(false); setSimulatorOpen(true); }}
              className="mt-4 bg-[#1f2a1d] hover:bg-[#2a3827] text-white text-sm font-semibold px-5 py-3 rounded-full transition-colors inline-block text-center"
            >
              Pruébalo en Vivo
            </button>
          </div>
        </div>
      </div>

      {/* Main Hero Copy Container */}
      <div className="relative z-10 flex flex-col items-center text-center pt-24 sm:pt-28 md:pt-32 px-4 sm:px-6">
        <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-semibold text-blue-400 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          Ingeniería de Software II - Grupo 18
        </div>
        <h1
          className="font-extrabold leading-[1.05] sm:leading-[0.95] text-white text-[2.2rem] sm:text-5xl md:text-6xl lg:text-[4.5rem] xl:text-[5.25rem] max-w-5xl tracking-tight"
          style={{ letterSpacing: '-0.025em' }}
        >
          Votación Universitaria{' '}
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-red-400 bg-clip-text text-transparent block mt-1 sm:mt-2">
            Segura, Inmutable
            <br className="hidden sm:block" /> y Biométrica
          </span>
        </h1>
        <p className="mt-6 sm:mt-8 text-slate-300 font-medium sm:font-normal text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl px-2">
          Plataforma descentralizada de sufragio electrónico con validación biométrica facial basada en Inteligencia Artificial y registro inmutable en Blockchain para la Corte Electoral de la UAGRM.
        </p>

        {/* Centered CTA Button to Production Login */}
        <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => setSimulatorOpen(true)}
            className="inline-flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm sm:text-base px-8 py-4 rounded-full shadow-lg shadow-blue-500/20 hover:shadow-xl hover:scale-[1.03] transition-all cursor-pointer group"
          >
            <span>Probar Simulador IA</span>
            <Sparkles className="w-4 h-4 text-cyan-300 group-hover:animate-spin" />
          </button>
          <a
            href="#solucion"
            className="inline-flex items-center justify-center gap-2 bg-slate-800/80 border border-slate-700 hover:bg-slate-700 text-slate-200 font-semibold text-sm sm:text-base px-8 py-4 rounded-full hover:scale-[1.03] transition-all cursor-pointer"
          >
            <span>Ver Especificaciones</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>

      {/* PAGE SCROLLABLE SECTIONS (Visible when scrolling down on long layout) */}
      <div className="relative w-full z-10 bg-[#0f172a]/95 backdrop-blur-xl rounded-t-[3rem] shadow-2xl border-t border-slate-800/80 -mt-10 text-slate-200">
        
        {/* SOLUCIÓN SECTION */}
        <section id="solucion" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 border-b border-slate-800/60">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left side: Heading and Vision */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full text-xs font-semibold text-cyan-400">
                <Sparkles className="w-3.5 h-3.5" />
                Nuestra Solución
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Infraestructura privada y soberana para la <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Corte Electoral de la UAGRM</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                El sistema surge como respuesta a las vulnerabilidades de los métodos tradicionales de votación. A diferencia de las soluciones comerciales, <strong>VotoChain</strong> se concibe como una plataforma interna y transparente para la comunidad universitaria.
              </p>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Mediante la convergencia de Blockchain e Inteligencia Artificial, automatizamos el sufragio garantizando el anonimato absoluto del elector, el voto paritario y la inmutabilidad de los resultados finales.
              </p>
              <div className="pt-4">
                <button 
                  onClick={() => setSimulatorOpen(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors cursor-pointer shadow-md shadow-blue-600/20"
                >
                  Consultar al Asistente IA 🤖
                </button>
              </div>
            </div>

            {/* Right side: Values/Stats Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Pillar 1 */}
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col justify-between h-56 text-left hover:border-blue-500/30 transition-colors">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center mb-4">
                    <Target className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-lg mb-1">Criptografía Blockchain</h3>
                  <p className="text-xs text-slate-300 leading-normal">
                    Cada sufragio se empaqueta e inserta en un Smart Contract de la red descentralizada, impidiendo cualquier edición o eliminación del registro de votos.
                  </p>
                </div>
                <span className="text-xs font-bold text-blue-400 tracking-widest uppercase">Inmutabilidad</span>
              </div>

              {/* Pillar 2 */}
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col justify-between h-56 text-left hover:border-cyan-500/30 transition-colors">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center mb-3">
                    <Check className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base mb-1">Validación Biométrica</h3>
                  <p className="text-xs text-slate-300 leading-normal">
                    Reconocimiento facial de última generación (SSD MobileNet V1 + ResNet-34) que efectúa un cruce entre una selfie en vivo y la fotografía de la C.I.
                  </p>
                </div>
                <span className="text-xs font-bold text-cyan-400 tracking-widest uppercase">Seguridad Facial</span>
              </div>

              {/* Pillar 3 */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-950/40 to-slate-900/60 border border-blue-500/20 flex flex-col justify-between h-56 text-left hover:border-blue-500/40 transition-colors">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-4 shadow-lg shadow-blue-600/30">
                    <Flame className="w-5 h-5 text-cyan-300" />
                  </div>
                  <h3 className="font-bold text-white text-lg mb-1">OCR Inteligente</h3>
                  <p className="text-xs text-slate-200 leading-normal">
                    Procesamiento de imágenes con Sharp y Tesseract.js local, complementado con Gemini 1.5 Flash para extraer nombres y C.I. de forma segura y sin transcripción manual.
                  </p>
                </div>
                <span className="text-xs font-bold text-cyan-300 tracking-widest uppercase">Lectura de C.I.</span>
              </div>

              {/* Pillar 4 */}
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col justify-between h-56 text-left hover:border-red-500/30 transition-colors">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center mb-4">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-sm mb-1">Integridad Paritaria</h3>
                  <p className="text-xs text-slate-300 leading-normal">
                    Cálculo automático y ponderado bajo la fórmula de cogobierno paritario (50% docente / 50% estudiantil) administrado de forma descentralizada.
                  </p>
                </div>
                <span className="text-xs font-bold text-red-400 tracking-widest uppercase">Voto Ponderado</span>
              </div>

            </div>
          </div>
        </section>

        {/* FLUX / HOW IT WORKS SECTION */}
        <section id="how" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 border-b border-slate-800/60">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              Flujo Operativo Digital
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              ¿Cómo se realiza el proceso de sufragio?
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              El flujo de votación está diseñado para ejecutarse en 3 pasos sencillos y rápidos, manteniendo la máxima transparencia criptográfica sin sacrificar el anonimato.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            
            {/* Step 1 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/60 transition-all group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-blue-500/10 select-none group-hover:text-blue-500/20 transition-colors font-mono">01</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">🪪</span>
                <h3 className="font-bold text-white text-lg mb-2">Ingreso y OCR del Carnet</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  El elector se loguea con sus credenciales institucionales y escanea su carnet de identidad. La IA valida que corresponda a un votante activo y habilitado en la whitelist del padrón.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/60 transition-all group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-cyan-500/10 select-none group-hover:text-cyan-500/20 transition-colors font-mono">02</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">📸</span>
                <h3 className="font-bold text-white text-lg mb-2">Validación Biométrica Facial</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Se captura una selfie en vivo. El sistema utiliza redes neuronales avanzadas para comparar el rostro con la foto del carnet (distancia menor a 0.6), asegurando la presencia real y previniendo suplantaciones.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/60 transition-all group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-red-500/10 select-none group-hover:text-red-500/20 transition-colors font-mono">03</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">🗳️</span>
                <h3 className="font-bold text-white text-lg mb-2">Emisión y Sellado Blockchain</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  El elector selecciona su voto en la papeleta digital. El Smart Contract registra el sufragio de forma anónima, inhabilita al elector para prevenir votos dobles y entrega un comprobante digital con el TxHash.
                </p>
              </div>
            </div>

          </div>
        </section>

      </div>

      {/* CONTÁCTANOS Wrapper which has solid dark background to cover animated backdrop */}
      <div className="relative w-full z-10 bg-[#0b0f19] border-t border-slate-900 rounded-t-[3rem] shadow-2xl">
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 text-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            
            {/* Left side: Contact Meta and info */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-8 bg-slate-900/80 text-white p-8 sm:p-10 rounded-3xl text-left border border-slate-800">
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
                  Soporte y <span className="text-blue-400">Consultas</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  ¿Tienes dudas sobre la validación biométrica, el despliegue del Smart Contract o requieres información sobre auditorías y simulacros electorales en la UAGRM? Ponte en contacto con los desarrolladores del Grupo 18.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-800 text-xs sm:text-sm">
                <div>
                  <span className="block text-slate-400 text-xs uppercase font-semibold mb-1">Director Técnico (Klaus Parada)</span>
                  <a href="mailto:klausparada056@gmail.com" className="text-white hover:text-blue-400 transition-colors font-bold text-base sm:text-lg">
                    klausparada056@gmail.com
                  </a>
                </div>
                <div>
                  <span className="block text-slate-400 text-xs uppercase font-semibold mb-1">Consultas del Proyecto</span>
                  <span className="text-white font-bold text-base sm:text-lg">
                    +591 75044234
                  </span>
                </div>
              </div>

              {/* Social Networks Links */}
              <div className="pt-6 border-t border-slate-800">
                <span className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2.5">
                  Enlaces oficiales del proyecto:
                </span>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setToastMessage("¡Conectando con la plataforma oficial de la UAGRM!")}
                    className="px-3 py-1.5 rounded-lg bg-slate-850 text-xs text-white/95 font-bold hover:bg-blue-600 hover:text-white transition-colors cursor-pointer border border-slate-800"
                  >
                    Portal UAGRM
                  </button>
                  <button 
                    onClick={() => setToastMessage("¡Abriendo repositorio de GitHub del proyecto!")}
                    className="px-3 py-1.5 rounded-lg bg-slate-850 text-xs text-white/95 font-bold hover:bg-blue-600 hover:text-white transition-colors cursor-pointer border border-slate-800"
                  >
                    GitHub Code
                  </button>
                  <button 
                    onClick={() => setToastMessage("¡Conectando con el sitio oficial de la Corte Electoral (CEU)!")}
                    className="px-3 py-1.5 rounded-lg bg-slate-850 text-xs text-white/95 font-bold hover:bg-blue-600 hover:text-white transition-colors cursor-pointer border border-slate-800"
                  >
                    Corte Electoral
                  </button>
                </div>
              </div>
            </div>

            {/* Right side: Modern Contact Form */}
            <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800/80 p-8 sm:p-10 rounded-3xl flex flex-col justify-between text-left backdrop-blur-md">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">Formulario de Consulta</h3>
                <p className="text-xs sm:text-sm text-slate-300 mb-6">
                  Envía tus consultas técnicas o requerimientos a Klaus Parada y Diogo Nicolás. Responderemos de forma personalizada a tu correo institucional.
                </p>

                {contactSubmitted ? (
                  <div className="bg-blue-950/20 border border-blue-800/50 p-6 rounded-2xl text-slate-200 space-y-4">
                    <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold shadow-md shadow-blue-600/30">✓</div>
                    
                    {emailStatus === 'success' ? (
                      <>
                        <h3 className="font-bold text-xl text-white">¡Mensaje enviado directamente!</h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          Hola <strong className="text-white">{contactName}</strong>, tu consulta se ha transmitido mediante EmailJS a nuestro desarrollador principal (<strong className="text-blue-400 underline">klausparada056@gmail.com</strong>). Nos pondremos en contacto contigo en breve.
                        </p>
                      </>
                    ) : emailStatus === 'error' ? (
                      <>
                        <h3 className="font-bold text-xl text-red-400">Error de conexión directa</h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          No pudimos procesar la entrega automática por error de credenciales en EmailJS. Puedes usar el botón alternativo de abajo para enviarlo vía Gmail Web:
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-bold text-xl text-white">¡Mensaje pre-procesado con éxito!</h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          ¡Hola <strong>{contactName}</strong>! Has ingresado la información de contacto correctamente. Para habilitar el envío automático hacia tu correo personal, puedes configurar EmailJS en las variables de entorno de tu archivo <code>.env</code> local.
                        </p>
                      </>
                    )}

                    <div className="space-y-3 bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-inner">
                      <p className="text-xs font-bold text-white uppercase tracking-wider">Tu mensaje redactado:</p>
                      <div className="text-xs text-slate-300 space-y-1 font-mono">
                        <div><strong className="text-white">De:</strong> {contactEmail}</div>
                        <div><strong className="text-white">Para:</strong> klausparada056@gmail.com</div>
                        <div><strong className="text-white">Asunto:</strong> Consulta VotoChain - {contactName}</div>
                        <div className="border-t border-slate-800 mt-2 pt-2 whitespace-pre-wrap italic text-slate-400">
                          "{contactMessage}"
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 pt-2">
                      <a 
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=klausparada056@gmail.com&su=${encodeURIComponent(`Consulta VotoChain UAGRM - ${contactName}`)}&body=${encodeURIComponent(`Hola Klaus Parada,\\n\\nNombre del interesado: ${contactName}\\nCorreo de contacto: ${contactEmail}\\n\\nDetalle de la consulta:\\n"${contactMessage}"\\n\\n---\\nEnviado desde el portal VotoChain UAGRM.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-[#ea4335] hover:bg-[#d62f22] text-white text-xs sm:text-sm font-bold py-3.5 rounded-full shadow-sm hover:shadow-md transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                        <span>Enviar con Gmail Web como alternativa</span>
                      </a>
                    </div>

                    <div className="text-center pt-2">
                      <button 
                        onClick={() => {
                          setContactSubmitted(false);
                          setContactName('');
                          setContactEmail('');
                          setContactMessage('');
                          setEmailStatus('idle');
                        }}
                        className="text-xs font-semibold text-blue-400 underline hover:text-blue-300 cursor-pointer"
                      >
                        Redactar otro mensaje
                      </button>
                    </div>
                  </div>
                ) : (
                  <form 
                    onSubmit={handleContactSubmit}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-bold text-white mb-1.5 uppercase">Nombre Completo</label>
                      <input 
                        type="text" 
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Ej. Juan Pérez" 
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold text-white mb-1.5 uppercase">Correo Electrónico</label>
                      <input 
                        type="email" 
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="juan@uagrm.edu.bo" 
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white mb-1.5 uppercase">Consulta o Mensaje</label>
                      <textarea 
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Escribe aquí tus dudas técnicas sobre el sistema de votación..." 
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors resize-none"
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={emailSending}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition-colors cursor-pointer text-center mt-2 shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {emailSending ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 00 5.373 5.373 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.04.149 5.883 4 8.291l1-1.4z" />
                          </svg>
                          <span>Enviando directamente...</span>
                        </>
                      ) : (
                        <span>Enviar consulta</span>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </section>

        {/* Copy footer */}
        <footer className="relative w-full text-center py-8 z-10 text-slate-400 text-xs border-t border-slate-900 max-w-7xl mx-auto">
          <p>© 2026 VotoChain Solutions. Desarrollado por Klaus Parada & Diogo Nicolás para Ingeniería de Software II - UAGRM. Todos los derechos reservados.</p>
        </footer>
      </div>

      {/* Floating Chat Bot Trigger (FAB) */}
      {!simulatorOpen && (
        <button
          onClick={() => setSimulatorOpen(true)}
          className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 bg-blue-600 hover:bg-blue-500 text-white p-4 sm:p-4.5 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 border border-blue-400/40 group cursor-pointer flex items-center justify-center"
          title="Consultar Asistente IA"
        >
          {/* Subtle Online Dot indicator */}
          <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-cyan-400 border-2 border-blue-600 rounded-full animate-pulse" />
          
          <MessageSquare className="w-6 h-6 text-white group-hover:rotate-6 transition-transform" />
          
          {/* Subtle tooltip text popping on hover to the left */}
          <span className="absolute right-15 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-800 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap shadow-md pointer-events-none">
            Consultar Asistente IA 🤖
          </span>
        </button>
      )}

      {/* Toast Notice */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-cyan-400 px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 border border-slate-800 text-xs sm:text-sm animate-[bounce_1s_infinite]">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold text-white">{toastMessage}</span>
        </div>
      )}


      {/* INTERACTIVE VOTOCHAIN SIMULATOR DRAWER / MODAL */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${
          simulatorOpen ? 'opacity-100 pointer-events-auto scale-100' : 'opacity-0 pointer-events-none scale-95'
        }`}
      >
        {/* Backdrop filter */}
        <div 
          onClick={() => setSimulatorOpen(false)} 
          className="absolute inset-0 bg-[#070b13]/80 backdrop-blur-md" 
        />

        {/* Simulator Frame - Clean Centered Single-pane Chat */}
        <div className="relative w-full max-w-2xl h-[88vh] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col z-10 transition-transform duration-300 text-slate-200">
          
          {/* Header on small screens */}
          <div className="absolute top-4 right-4 z-40">
            <button 
              onClick={() => setSimulatorOpen(false)}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-white hover:bg-slate-700 transition-colors shadow-lg cursor-pointer animate-fade-in"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Window with VotoChain AI */}
          <div className="flex-1 flex flex-col justify-between bg-slate-950 h-full overflow-hidden">
            
            {/* Bot Info Header */}
            <div className="p-4 bg-slate-900 border-b border-slate-850 flex items-center gap-3">
              <span className="text-3xl bg-slate-850 p-2 rounded-xl">{VOTOCHAIN_AI_BOT.avatar}</span>
              <div>
                <h3 className="font-bold text-white text-base leading-tight">{VOTOCHAIN_AI_BOT.name}</h3>
                <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                  {VOTOCHAIN_AI_BOT.role}
                </span>
              </div>
            </div>

            {/* Message Area */}
            <div 
              ref={scrollRef}
              className="flex-1 p-4 overflow-y-auto space-y-3"
            >
              <div className="flex justify-center my-2">
                <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Configuración IA Activa: {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}
                </span>
              </div>

              {chatMessages.map((msg, index) => {
                const isCoach = msg.sender === 'coach';
                return (
                  <div
                    key={index}
                    className={`flex flex-col max-w-[85%] ${isCoach ? 'mr-auto items-start' : 'ml-auto items-end'}`}
                  >
                    <div 
                      className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                        isCoach 
                          ? 'bg-slate-900 text-slate-200 border border-slate-800 shadow-sm rounded-tl-none' 
                          : 'bg-blue-600 text-white rounded-tr-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1 px-1">{msg.time}</span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex flex-col max-w-[85%] mr-auto items-start">
                  <div className="p-3 bg-slate-900 text-slate-400 rounded-2xl rounded-tl-none border border-slate-800 flex items-center gap-1">
                    <span className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Presets suggestions bar */}
            <div className="px-4 py-2 bg-slate-900 border-t border-b border-slate-850 overflow-x-auto flex gap-2 whitespace-nowrap scrollbar-none">
              {VOTOCHAIN_AI_BOT.presets.map((preset, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(preset)}
                  className="bg-slate-850 hover:bg-slate-850 border border-slate-800 text-xs text-slate-300 px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer shadow-xs inline-block"
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* User Input controls */}
            <div className="p-4 bg-slate-900 border-t border-slate-850">
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(userInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={`Envíale un mensaje a ${VOTOCHAIN_AI_BOT.name}...`}
                  className="flex-1 bg-slate-950 hover:bg-slate-900/50 focus:bg-slate-950 transition-colors border border-slate-800 rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-slate-200"
                />
                <button
                  type="submit"
                  disabled={!userInput.trim()}
                  className="bg-blue-600 hover:bg-blue-500 text-white w-10 sm:w-12 h-10 sm:h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Send className="w-4.5 h-4.5" />
                </button>
              </form>
              <p className="text-[10px] text-slate-400 text-center mt-2.5 flex items-center justify-center gap-1">
                <Star className="w-3.5 h-3.5 text-blue-500 fill-blue-500" />
                Simulador interactivo del proyecto de Votación UAGRM. Puedes chatear sin límite.
              </p>
            </div>
            
          </div>
        </div>
      </div>

    </section>
  );
}
