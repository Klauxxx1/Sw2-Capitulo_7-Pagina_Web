import { useState, useEffect, useRef, FormEvent } from 'react';
import { LogIn, UserPlus, Play, Sparkles, Menu, X, Check, ArrowRight, MessageSquare, Flame, BarChart2, Star, Target, Send, ShieldAlert } from 'lucide-react';
import emailjs from '@emailjs/browser';
import BoomerangVideoBg from './BoomerangVideoBg';

const BG_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_131941_d136af49-e243-493a-be14-6ff3f24e09e6.mp4';

// Preset virtual coach
const COACH_AI_BOT = {
  id: 'coach-ai',
  name: 'Coach Virtual AI',
  role: 'Inteligencia de Enfoque, Productividad y Liderazgo',
  avatar: '🤖',
  initialGreeting: '¡Hola! Soy tu Coach Virtual AI, entrenado para brindarte claridad estratégica, hábitos de alto rendimiento y técnicas de enfoque mental. ¿En qué objetivo o hábito práctico deseas trabajar hoy?',
  presets: [
    '¿Cómo reduzco mi nivel de estrés laboral?',
    'Rutina de enfoque de 25 minutos',
    'Estrategias para liderar equipos',
    '¿Cómo solicitar un aumento de sueldo?'
  ]
};

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Custom interactive overlay states
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'coach'; text: string; time: string }>>([
    { sender: 'coach', text: COACH_AI_BOT.initialGreeting, time: 'Ahora' }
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
      let fallbackReply = 'Hola. Por el momento tengo una leve dificultad para enlazar con mi base de conocimientos IA principal. ¿Te gustaría consultar sobre técnicas de bienestar, productividad, o conocer los datos del directo de coaching?';
      const lowercaseText = textToSend.toLowerCase();
      
      if (lowercaseText.includes('contacto') || lowercaseText.includes('correo') || lowercaseText.includes('mail') || lowercaseText.includes('escribir') || lowercaseText.includes('comentario')) {
        fallbackReply = 'Puedes contactar directamente con el director de coaching de Coach Virtual SRL, Sebastián Mujica, escribiendo a su correo corporativo: "sebastiamojica215@gmail.com". También puedes utilizar el formulario seguro de mensajes al fondo de nuestro portal web.';
      } else if (lowercaseText.includes('estrés') || lowercaseText.includes('ansiedad')) {
        fallbackReply = 'Suele ayudar mucho respirar de forma pausada (4s inhalar, 4s sostener, 4s exhalar) y concentrarse en una sola acción concreta a la vez. No dudes en escribir a sebastiamojica215@gmail.com para mentoría individual.';
      } else if (lowercaseText.includes('procrastinar') || lowercaseText.includes('bloqueo')) {
        fallbackReply = 'Te sugiero probar la técnica de los 5 minutos: comprométete a trabajar en la tarea solo 5 minutos sin interrupciones. Por lo general, la resistencia disminuye al empezar.';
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
            to_email: 'sebastiamojica215@gmail.com',
            to_name: 'Sebastián Mujica',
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
    { href: '#empresa', label: 'Empresa' },
    { href: '#how', label: 'Cómo Funciona' },
    { href: '#contact', label: 'Contáctanos' },
  ];

  return (
    <section className="relative w-full min-h-screen text-[#1f2a1d]">
      {/* Dynamic Boomerang Video Background */}
      <BoomerangVideoBg src={BG_VIDEO} className="fixed inset-0 w-full h-full -z-10 pointer-events-none" />
      
      {/* Light Overlay on top of the looping canvas for enhanced text legibility */}
      <div className="fixed inset-0 bg-white/10 pointer-events-none -z-10" />

      {/* Hero Viewport Folding Container */}
      <div className="relative w-full min-h-screen lg:h-screen flex flex-col justify-between overflow-hidden pb-10">

      {/* Primary Navigation */}
      <nav className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 sm:px-6 md:px-10 py-4 sm:py-6">
        <div className="flex items-center gap-2 text-[#2d3a2a]">
          <span className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-[#1f2a1d]">
            Coach Virtual SRL<sup className="text-[10px] sm:text-xs font-semibold">TM</sup>
          </span>
        </div>

        {/* Desktop Links Pill */}
        <div className="hidden lg:flex items-center gap-1 bg-white/70 backdrop-blur-md rounded-full px-6 py-1.5 shadow-sm border border-white/60">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm px-4 py-2 font-medium text-[#4b5b47] hover:text-[#1f2a1d] transition-colors"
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
        <h1
          className="font-normal leading-[1.05] sm:leading-[0.95] text-[#336443] text-[2.2rem] sm:text-5xl md:text-6xl lg:text-[4.75rem] xl:text-[5.5rem] max-w-5xl"
          style={{ letterSpacing: '-0.035em' }}
        >
          Cierra la brecha{' '}
          <span className="text-[#85AB8B] block mt-1 sm:mt-0">
            entre hábitos
            <br className="hidden sm:block" /> y alto rendimiento
          </span>
        </h1>
        <p className="mt-6 sm:mt-8 text-[#2d3a2a] font-medium sm:font-normal text-sm sm:text-base md:text-lg leading-relaxed max-w-xl px-2">
          Transforma metas dispersas en hábitos diarios mediante coaching inteligente adaptado a tu ritmo, mentalidad y carrera.
        </p>

        {/* Centered CTA Button to Production Login */}
        <div className="mt-8 sm:mt-12">
          <a
            href="https://coachvirtualfis.netlify.app/login"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 bg-[#1f2a1d] hover:bg-[#2a3827] text-white font-semibold text-sm sm:text-base px-8 py-4 rounded-full shadow-lg hover:shadow-xl hover:scale-[1.03] transition-all cursor-pointer group"
          >
            <span>Ingresar a la Plataforma</span>
            <Sparkles className="w-4 h-4 text-[#85AB8B] group-hover:animate-spin" />
          </a>
        </div>
      </div>
    </div>

      {/* PAGE SCROLLABLE SECTIONS (Visible when scrolling down on long layout) */}
      <div className="relative w-full z-10 bg-white/75 backdrop-blur-xl rounded-t-[3rem] shadow-2xl border-t border-[#85AB8B]/20 -mt-10">
        
        {/* EMPRESA SECTION */}
        <section id="empresa" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 border-b border-gray-100">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left side: Heading and Core Vision */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 bg-[#85AB8B]/10 border border-[#85AB8B]/30 px-3 py-1 rounded-full text-xs font-semibold text-[#336443]">
                <Sparkles className="w-3.5 h-3.5" />
                Nuestra Identidad
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#1f2a1d] leading-tight" style={{ fontFamily: '"Neue Haas Grotesk Display Pro 55 Roman", "Neue Haas Grotesk Text Pro", sans-serif' }}>
                Empresa pionera en el desarrollo del <span className="text-[#336443]">enfoque cognitivo</span>
              </h2>
              <p className="text-sm sm:text-base text-[#4b5b47] leading-relaxed">
                En <strong>Coach Virtual</strong>, estamos convencidos de que el rendimiento no se trata de hacer más tareas en menos tiempo, sino de entrenar tu concentración con propósito, claridad y paz mental.
              </p>
              <p className="text-xs sm:text-sm text-[#4b5b47] leading-relaxed">
                No inventamos algoritmos ruidosos de telemetría. Diseñamos dinámicas de conversación inteligente y acompañamiento guiado diario que se adaptan a tu biorritmo profesional.
              </p>
              <div className="pt-4">
                <button 
                  onClick={() => setSimulatorOpen(true)}
                  className="bg-[#1f2a1d] hover:bg-[#2a3827] text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors cursor-pointer shadow-sm"
                >
                  Chatea con el bot
                </button>
              </div>
            </div>

            {/* Right side: Values/Stats Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Pillar 1 */}
              <div className="p-6 rounded-2xl bg-[#85AB8B]/10 border border-[#85AB8B]/20 flex flex-col justify-between h-56 text-left">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#336443] text-white flex items-center justify-center mb-4 shadow-sm">
                    <Target className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-[#1f2a1d] text-lg mb-1">Cero Fricción</h3>
                  <p className="text-xs text-[#4b5b47] leading-normal">
                    La mayoría de software de hábitos te agota antes de empezar. Ofrecemos coaching de solo texto que respeta tus ritmos neurobiológicos.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#336443] tracking-widest uppercase">Pilar Esencial</span>
              </div>

              {/* Pillar 2 */}
              <div className="p-6 rounded-2xl bg-[#85AB8B]/10 border border-[#85AB8B]/20 flex flex-col justify-between h-56 text-left">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#336443] text-white flex items-center justify-center mb-3 shadow-sm">
                    <Check className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-[#1f2a1d] text-base mb-1">Altamente Humano</h3>
                  <p className="text-xs text-[#4b5b47] leading-normal">
                    Calibrado con un tono cálido y asertivo desarrollado por coaches de alto rendimiento y especialistas en bienestar mental.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#336443] tracking-widest uppercase">Diseño de Tono</span>
              </div>

              {/* Pillar 3: Salud y Vitalidad Física */}
              <div className="p-6 rounded-2xl bg-[#1f2a1d] text-white flex flex-col justify-between h-56 text-left">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#336443] text-white flex items-center justify-center mb-4 shadow-sm">
                    <Flame className="w-5 h-5 text-[#85AB8B]" />
                  </div>
                  <h3 className="font-bold text-white text-lg mb-1">Vitalidad Física Integrada</h3>
                  <p className="text-xs text-white/80 leading-normal">
                    Fomenta hábitos de movimiento regular, nutrición consciente y descanso óptimo para que tu cuerpo soporte el alto rendimiento intelectual.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#85AB8B] tracking-widest uppercase">Cuerpo y Energía</span>
              </div>

              {/* Pillar 4: Estilo de Vida Equilibrado */}
              <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col justify-between h-56 text-left">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#c5dac7] text-[#336443] flex items-center justify-center mb-4 shadow-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-[#1f2a1d] text-sm mb-1">Hábitos y Estilo Saludable</h3>
                  <p className="text-xs text-[#4b5b47] leading-normal">
                    Modela rutinas estables de postura, hidratación continua y desconexión digital para alcanzar un estilo de vida balanceado y libre de fatiga.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#336443] tracking-widest uppercase">Estilo de Vida</span>
              </div>

            </div>
          </div>
        </section>

        {/* CÓMO FUNCIONA SECTION */}
        <section id="how" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 border-b border-gray-100">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-1.5 bg-[#85AB8B]/15 text-[#336443] px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              El Proceso de Tres Pasos
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1f2a1d]">
              ¿Cómo logramos alinear tu enfoque diario?
            </h2>
            <p className="text-[#4b5b47] text-sm sm:text-base leading-relaxed">
              No necesitas instalar aplicaciones engorrosas ni programar sistemas complejos. Nuestra arquitectura funciona como un flujo conversacional limpio, continuo y siempre disponible.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            
            {/* Step 1 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-white border border-[#85AB8B]/20 hover:border-[#85AB8B]/40 transition-all hover:shadow-lg group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-[#85AB8B]/20 select-none group-hover:text-[#85AB8B]/30 transition-colors font-mono">01</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">🎯</span>
                <h3 className="font-bold text-[#1f2a1d] text-lg mb-2">Define tus hábitos clave</h3>
                <p className="text-xs sm:text-sm text-[#4b5b47] leading-relaxed">
                  Establece de 1 a 4 hábitos simples en nuestra barra integrada de progreso rápido. Estos se graban localmente para garantizar tu absoluta privacidad y concentración diaria.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-white border border-[#85AB8B]/20 hover:border-[#85AB8B]/40 transition-all hover:shadow-lg group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-[#85AB8B]/20 select-none group-hover:text-[#85AB8B]/30 transition-colors font-mono">02</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">🗣️</span>
                <h3 className="font-bold text-[#1f2a1d] text-lg mb-2">Haz Chateos Guiados</h3>
                <p className="text-xs sm:text-sm text-[#4b5b47] leading-relaxed">
                  Nuestros mentores dedicados te guiarán con base en técnicas de terapia de comportamiento cognitivo y dinámicas de productividad ágil. Elige el estilo de respuesta óptimo para ti.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative flex flex-col p-6 rounded-2xl bg-white border border-[#85AB8B]/20 hover:border-[#85AB8B]/40 transition-all hover:shadow-lg group">
              <span className="absolute -top-6 left-6 text-7xl font-extrabold text-[#85AB8B]/20 select-none group-hover:text-[#85AB8B]/30 transition-colors font-mono">03</span>
              <div className="mt-4">
                <span className="text-3xl mb-4 inline-block">⚡</span>
                <h3 className="font-bold text-[#1f2a1d] text-lg mb-2">Evalúa y Sigue la Racha</h3>
                <p className="text-xs sm:text-sm text-[#4b5b47] leading-relaxed">
                  Visualiza el progreso con nuestro micro-gráfico de rachas. Cada conversación con los mentores refuerza los bloques de enfoque profundo para construir una mente equilibrada y de alto rendimiento.
                </p>
              </div>
            </div>

          </div>
        </section>

      </div>

      {/* CONTÁCTANOS Wrapper which has solid white background to cover looping video */}
      <div className="relative w-full z-10 bg-white border-t border-gray-100 rounded-t-[3rem] shadow-2xl">
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            
            {/* Left side: Contact Meta and info */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-8 bg-[#1f2a1d] text-white p-8 sm:p-10 rounded-3xl text-left">
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
                  Hablemos de tus <span className="text-[#85AB8B]">próximos pasos</span>
                </h2>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  ¿Deseas implementar Coach Virtual corporativo en tu organización para potenciar la resiliencia mental de tu equipo? ¿O simplemente necesitas asistencia técnica? Estamos siempre a tu disposición.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/10 text-xs sm:text-sm">
                <div>
                  <span className="block text-white/50 text-xs uppercase font-semibold mb-1">Escríbenos</span>
                  <a href="mailto:sebastiamojica215@gmail.com" className="text-white hover:text-[#85AB8B] transition-colors font-bold text-base sm:text-lg">
                    sebastiamojica215@gmail.com
                  </a>
                </div>
                <div>
                  <span className="block text-white/50 text-xs uppercase font-semibold mb-1">Llamadas o Consultas</span>
                  <span className="text-white hover:text-[#85AB8B] transition-colors font-bold text-base sm:text-lg">
                    +591 76894730
                  </span>
                </div>
              </div>

              {/* Social Networks Links */}
              <div className="pt-6 border-t border-white/10">
                <span className="block text-white/50 text-[10px] uppercase font-bold tracking-wider mb-2.5">
                  Conéctate con nuestro flujo:
                </span>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setToastMessage("¡Conectando con nuestro perfil de Instagram!")}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white/95 font-bold hover:bg-[#85AB8B] hover:text-[#1f2a1d] transition-colors cursor-pointer"
                  >
                    Instagram
                  </button>
                  <button 
                    onClick={() => setToastMessage("¡Conectando con nuestro canal corporativo de LinkedIn!")}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white/95 font-bold hover:bg-[#85AB8B] hover:text-[#1f2a1d] transition-colors cursor-pointer"
                  >
                    LinkedIn
                  </button>
                  <button 
                    onClick={() => setToastMessage("¡Conectando con @CoachVirtual en Twitter / X!")}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white/95 font-bold hover:bg-[#85AB8B] hover:text-[#1f2a1d] transition-colors cursor-pointer"
                  >
                    Twitter / X
                  </button>
                  <button 
                    onClick={() => setToastMessage("¡Abriendo canal oficial en YouTube!")}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white/95 font-bold hover:bg-[#85AB8B] hover:text-[#1f2a1d] transition-colors cursor-pointer"
                  >
                    YouTube
                  </button>
                </div>
              </div>
            </div>

            {/* Right side: Modern Contact Form */}
            <div className="lg:col-span-7 bg-gray-50/50 border border-gray-100 p-8 sm:p-10 rounded-3xl flex flex-col justify-between text-left">
              <div>
                <h3 className="text-xl font-bold text-[#1f2a1d] mb-2">Déjanos tu mensaje</h3>
                <p className="text-xs sm:text-sm text-[#4b5b47] mb-6">
                  Cuéntanos tus metas o retos corporativos. Uno de nuestros coaches o especialistas técnicos te responderá en menos de 24 horas hábiles.
                </p>

                {contactSubmitted ? (
                  <div className="bg-[#85AB8B]/20 border border-[#85AB8B] p-6 rounded-2xl text-[#1f2a1d] space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[#336443] text-white flex items-center justify-center text-xl font-bold shadow-sm">✓</div>
                    
                    {emailStatus === 'success' ? (
                      <>
                        <h3 className="font-bold text-xl text-[#1f2a1d]">¡Mensaje enviado directamente!</h3>
                        <p className="text-sm text-[#4b5b47] leading-relaxed">
                          Hola <strong className="text-[#1f2a1d]">{contactName}</strong>, tu mensaje se ha transmitido de forma <strong>100% real, directa y segura</strong> mediante EmailJS a nuestro director de coaching (<strong className="text-[#336443] underline">sebastiamojica215@gmail.com</strong>). Nos pondremos en contacto contigo en breve.
                        </p>
                      </>
                    ) : emailStatus === 'error' ? (
                      <>
                        <h3 className="font-bold text-xl text-[#852a2a]">Error de conexión directa</h3>
                        <p className="text-sm text-[#4b5b47] leading-relaxed">
                          No pudimos procesar la entrega automática porque las credenciales de EmailJS configuradas son incorrectas o caducaron. No te preocupes, puedes usar el botón alternativo de abajo para enviarlo con Gmail Web:
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-bold text-xl text-[#1f2a1d]">¡Mensaje pre-procesado con éxito!</h3>
                        <p className="text-sm text-[#4b5b47] leading-relaxed">
                          ¡Hola <strong>{contactName}</strong>! Has ingresado la información de contacto correctamente. Para que el envío funcione de manera <strong>100% directa y automática</strong> hacia tu correo real sin abrir ventanas adicionales, puedes integrar tu cuenta gratuita de <strong>EmailJS</strong> con estas herramientas:
                        </p>

                        <div className="bg-white/80 border border-[#85AB8B]/30 rounded-xl p-4 text-xs space-y-2 text-[#2d3a2a]">
                          <p className="font-bold text-[#1f2a1d] uppercase tracking-wider">🛠️ Pasos para activar el Envío Directo:</p>
                          <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                            <li>Crea una cuenta gratuita en <a href="https://www.emailjs.com/" target="_blank" rel="noopener noreferrer" className="underline text-[#336443] font-bold">emailjs.com</a>.</li>
                            <li>En su panel, conecta tu cuenta de Google/Gmail como <strong>Email Service</strong>.</li>
                            <li>Crea una plantilla (template) que incluya <code>{"{{from_name}}"}</code>, <code>{"{{reply_to}}"}</code> y <code>{"{{message}}"}</code>.</li>
                            <li>Agrega las 3 variables de entorno en la configuración de este Applet en AI Studio:
                              <ul className="list-disc list-inside ml-4 mt-1 font-mono text-[10px] bg-gray-50 p-1.5 rounded">
                                <li><code>VITE_EMAILJS_SERVICE_ID</code></li>
                                <li><code>VITE_EMAILJS_TEMPLATE_ID</code></li>
                                <li><code>VITE_EMAILJS_PUBLIC_KEY</code></li>
                              </ul>
                            </li>
                          </ol>
                        </div>
                      </>
                    )}

                    <div className="space-y-3 bg-white/80 p-4 rounded-xl border border-[#85AB8B]/30 shadow-inner">
                      <p className="text-xs font-bold text-[#1f2a1d] uppercase tracking-wider">Tu mensaje redactado:</p>
                      <div className="text-xs text-[#4b5b47] space-y-1 font-mono">
                        <div><strong className="text-[#1f2a1d]">De:</strong> {contactEmail}</div>
                        <div><strong className="text-[#1f2a1d]">Para:</strong> sebastiamojica215@gmail.com</div>
                        <div><strong className="text-[#1f2a1d]">Asunto:</strong> Consulta Coach Virtual SRL - {contactName}</div>
                        <div className="border-t border-gray-200 mt-2 pt-2 whitespace-pre-wrap italic">
                          "{contactMessage}"
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 pt-2">
                      <a 
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=sebastiamojica215@gmail.com&su=${encodeURIComponent(`Consulta Coach Virtual SRL - ${contactName}`)}&body=${encodeURIComponent(`Hola Sebastián,\n\nNombre del interesado: ${contactName}\nCorreo de contacto: ${contactEmail}\n\nDetalle de la consulta:\n"${contactMessage}"\n\n---\nEnviado de forma segura desde el portal Coach Virtual SRL.`)}`}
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
                        className="text-xs font-semibold text-[#3d5638] underline hover:text-[#1f2a1d] cursor-pointer"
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
                      <label className="block text-xs font-bold text-[#1f2a1d] mb-1.5 uppercase">Nombre Completo</label>
                      <input 
                        type="text" 
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Ej. Juan Pérez" 
                        className="w-full bg-white border border-gray-200 focus:border-[#336443] focus:ring-1 focus:ring-[#336443] rounded-xl px-4 py-3 text-sm text-[#1f2a1d] placeholder-gray-400 focus:outline-none transition-colors"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold text-[#1f2a1d] mb-1.5 uppercase">Correo Electrónico</label>
                      <input 
                        type="email" 
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="juan@empresa.com" 
                        className="w-full bg-white border border-gray-200 focus:border-[#336443] focus:ring-1 focus:ring-[#336443] rounded-xl px-4 py-3 text-sm text-[#1f2a1d] placeholder-gray-400 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1f2a1d] mb-1.5 uppercase">¿Cómo te podemos ayudar?</label>
                      <textarea 
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Escribe tus requerimientos, metas u objetivos corporativos..." 
                        className="w-full bg-white border border-gray-200 focus:border-[#336443] focus:ring-1 focus:ring-[#336443] rounded-xl px-4 py-3 text-sm text-[#1f2a1d] placeholder-gray-400 focus:outline-none transition-colors resize-none"
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={emailSending}
                      className="w-full bg-[#1f2a1d] hover:bg-[#2a3827] text-white font-bold text-xs sm:text-sm py-3.5 rounded-full transition-colors cursor-pointer text-center mt-2 shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
                        <span>Enviar directamente</span>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </section>

        {/* Copy footer */}
        <footer className="relative w-full text-center py-8 z-10 text-[#4b5b47] text-xs border-t border-gray-100/60 max-w-7xl mx-auto">
          <p>© 2026 Coach Virtual SRL. Todos los derechos reservados. Diseñado para un enfoque libre de distracciones.</p>
        </footer>
      </div>

      {/* Floating Chat Bot Trigger (FAB) */}
      {!simulatorOpen && (
        <button
          onClick={() => setSimulatorOpen(true)}
          className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 bg-[#1f2a1d] hover:bg-[#336443] text-white p-4 sm:p-4.5 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 border border-[#85AB8B]/40 group cursor-pointer flex items-center justify-center"
          title="Chatea con el bot"
        >
          {/* Subtle Online Dot indicator */}
          <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-[#85AB8B] border-2 border-[#1f2a1d] rounded-full animate-pulse" />
          
          <MessageSquare className="w-6 h-6 text-white group-hover:rotate-6 transition-transform" />
          
          {/* Subtle tooltip text popping on hover to the left */}
          <span className="absolute right-15 bg-[#1f2a1d] text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-[#85AB8B]/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap shadow-md pointer-events-none">
            Chatea con el bot 🤖
          </span>
        </button>
      )}

      {/* Toast Notice */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1f2a1d] text-[#85AB8B] px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 border border-[#85AB8B]/20 text-xs sm:text-sm animate-[bounce_1s_infinite]">
          <Sparkles className="w-4 h-4 text-[#85AB8B]" />
          <span className="font-semibold text-white">{toastMessage}</span>
        </div>
      )}


      {/* INTERACTIVE COACH VIRTUAL MOBILE APP SIMULATOR DRAWER / MODAL */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${
          simulatorOpen ? 'opacity-100 pointer-events-auto scale-100' : 'opacity-0 pointer-events-none scale-95'
        }`}
      >
        {/* Backdrop filter */}
        <div 
          onClick={() => setSimulatorOpen(false)} 
          className="absolute inset-0 bg-[#1f2a1d]/60 backdrop-blur-md" 
        />

        {/* Simulator Frame - Clean Centered Single-pane Chat */}
        <div className="relative w-full max-w-2xl h-[88vh] bg-white rounded-3xl overflow-hidden shadow-2xl border border-white/20 flex flex-col z-10 transition-transform duration-300">
          
          {/* Header on small screens */}
          <div className="absolute top-4 right-4 z-40">
            <button 
              onClick={() => setSimulatorOpen(false)}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1f2a1d] text-white hover:bg-[#336443] transition-colors shadow-lg cursor-pointer animate-fade-in"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Window with Coach AI */}
          <div className="flex-1 flex flex-col justify-between bg-[#f8faf7] h-full overflow-hidden">
            
            {/* Mentor Info Header */}
            <div className="p-4 bg-white border-b border-[#85AB8B]/15 flex items-center gap-3">
              <span className="text-3xl bg-[#1f2a1d]/5 p-2 rounded-xl">{COACH_AI_BOT.avatar}</span>
              <div>
                <h3 className="font-bold text-[#1f2a1d] text-base leading-tight">{COACH_AI_BOT.name}</h3>
                <span className="text-xs text-[#4b5b47] font-medium flex items-center gap-1.5 mt-0.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  {COACH_AI_BOT.role}
                </span>
              </div>
            </div>

            {/* Message Area */}
            <div 
              ref={scrollRef}
              className="flex-1 p-4 overflow-y-auto space-y-3"
            >
              <div className="flex justify-center my-2">
                <span className="text-[10px] bg-[#85AB8B]/20 text-[#3d5638] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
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
                          ? 'bg-white text-[#1f2a1d] border border-[#85AB8B]/20 shadow-sm rounded-tl-none' 
                          : 'bg-[#336443] text-white rounded-tr-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-gray-400 mt-1 px-1">{msg.time}</span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex flex-col max-w-[85%] mr-auto items-start">
                  <div className="p-3 bg-white text-gray-500 rounded-2xl rounded-tl-none border border-[#85AB8B]/15 flex items-center gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Presets suggestions bar */}
            <div className="px-4 py-2 bg-[#f0f4f0] border-t border-b border-[#85AB8B]/10 overflow-x-auto flex gap-2 whitespace-nowrap scrollbar-none">
              {COACH_AI_BOT.presets.map((preset, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(preset)}
                  className="bg-white hover:bg-[#85AB8B]/10 border border-[#85AB8B]/20 text-xs text-[#2d3a2a] px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer shadow-xs inline-block"
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* User Input controls */}
            <div className="p-4 bg-white border-t border-[#85AB8B]/10">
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
                  placeholder={`Envíale un mensaje a ${COACH_AI_BOT.name}...`}
                  className="flex-1 bg-gray-50 hover:bg-gray-100/50 focus:bg-white transition-colors border border-gray-200 rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#336443] focus:border-[#336443] text-[#1f2a1d]"
                />
                <button
                  type="submit"
                  disabled={!userInput.trim()}
                  className="bg-[#336443] hover:bg-[#1f2a1d] text-white w-10 sm:w-12 h-10 sm:h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Send className="w-4.5 h-4.5" />
                </button>
              </form>
              <p className="text-[10px] text-gray-400 text-center mt-2.5 flex items-center justify-center gap-1">
                <Star className="w-3.5 h-3.5 text-[#85AB8B] fill-[#85AB8B]" />
                Simulador interactivo libre de Coach Virtual. Puedes chatear sin límite.
              </p>
            </div>
            
          </div>
        </div>
      </div>

    </section>
  );
}
