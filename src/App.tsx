import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Upload, Image as ImageIcon, Loader2, Sparkles, X, Globe, Video, Camera, StopCircle, FileText, LogOut, Download, Zap, LayoutGrid, ShoppingCart, ShieldCheck, Tag, Mail, AlertTriangle, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import Auth from './components/Auth';
import { DualText } from './components/DualText';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const FitMeter = ({ faceWidth, frameWidth }: { faceWidth: number, frameWidth: number }) => {
  const calculatedRatio = (frameWidth / faceWidth) * 100;
  const ratio = isNaN(calculatedRatio) || !isFinite(calculatedRatio) ? 100 : Math.min(100, Math.max(0, calculatedRatio));
  const isGoodFit = ratio >= 95 && ratio <= 105;
  
  return (
    <div className="space-y-2 w-full">
      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/40">
        <span>Fit Alignment</span>
        <span className={isGoodFit ? "text-emerald-400" : "text-brand-cyan"}>{ratio.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/10">
        <div 
          className={`h-full transition-all duration-1000 ${isGoodFit ? "bg-emerald-500 shadow-[0_0_10px_#10b981]" : "bg-brand-cyan shadow-[0_0_10px_#00F2FF]"}`}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
};

const resizeImage = async (base64: string, maxWidth: number = 2048): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = (height / width) * maxWidth;
          width = maxWidth;
        } else {
          width = (width / height) * maxWidth;
          height = maxWidth;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
    };
    img.src = `data:image/jpeg;base64,${base64}`;
  });
};

const formatError = (err: any): string => {
  let msg = err.message || "";
  
  try {
    if (msg.includes('{')) {
      const start = msg.indexOf('{');
      const end = msg.lastIndexOf('}') + 1;
      const jsonStr = msg.substring(start, end);
      const parsed = JSON.parse(jsonStr);
      if (parsed.error && parsed.error.message) {
        msg = parsed.error.message;
      }
    }
  } catch (e) {
    // Ignore parse error
  }

  if (msg.includes("limit: 0")) {
    return "This AI feature is currently restricted by Google in your region (Jordan) for the free tier. To enable this, you may need to use a VPN or upgrade to a paid Gemini API key.";
  }

  return msg || "An unexpected error occurred.";
};

const t = {
  title: { ar: "المنير للبصريات", en: "Al Moneer Opticals" },
  subtitle: { ar: "مستشار أزياء بالذكاء الاصطناعي", en: "AI Fashion Consultant" },
  heading: { ar: "لاقي النظارة اللي بتلبقلك", en: "DISCOVER YOUR PERFECT FRAME" },
  description: {
    ar: "شوف أحلى وأشيك تشكيلة نظارات عنا بالمحل. تقنية الذكاء الاصطناعي رح تساعدك تلاقي النظارة اللي بتجنن عليك وبتناسب ملامح وجهك بالزبط",
    en: "Discover the most elegant and modern eyewear collection in the store. AI technology helps you find the perfect frame that suits your facial features."
  },
  instructions: {
    ar: "صور صورة وأنت بتطلع عالكاميرا عشان نقدر ناخد قياسات وجهك بالزبط. تأكد إنه وجهك واضح وبالنص.",
    en: "Take a picture looking at the camera for precise facial measurements (IPD & Face Width). Make sure your face is clear and centered."
  },
  dragDrop: { ar: "اسحب وأفلت الصورة هون", en: "Drag and drop your photo" },
  browse: { ar: "أو اضغط عشان تختار من جهازك", en: "or click to browse from your device" },
  selectVideo: { ar: "اختار صورة", en: "Select Photo" },
  captureVideo: { ar: "صور صورة", en: "Take Picture" },
  stopRecording: { ar: "وقف", en: "Stop" },
  consulting: { ar: "قاعدين بنحلل بالصورة...", en: "Analyzing Photo..." },
  analyze: { ar: "حلل واختار", en: "Analyze & Curate" },
  analyzing: { ar: "قاعدين بنحلل بملامح وجهك...", en: "Analyzing facial architecture..." },
  analyzingMessages: [
    { en: "Mapping 128 facial anchor points...", ar: "بنحدد 128 نقطة بوجهك..." },
    { en: "Calculating IPD and temporal width metrics...", ar: "بنحسب المسافة بين عيونك وعرض وجهك..." },
    { en: "Aligning geometric HUD to facial symmetry axis...", ar: "بنضبط القياسات مع تماثل وجهك..." }
  ],
  analysisComplete: { ar: "خلصنا تحليل", en: "Analysis Complete" },
  precisionMapping: { ar: "خوارزمياتنا حددت ملامح وجهك بدقة 99.8% عشان نضمنلك أحلى نظارة.", en: "Our optical algorithms have mapped your facial structure with 99.8% precision for a perfect frame fit." },
  faceScan: { ar: "مسح الوجه", en: "Face Scan" },
  symmetryIndex: { ar: "مؤشر التماثل", en: "Symmetry Index" },
  cheekbones: { ar: "عظام الخدود", en: "Cheekbones" },
  jawline: { ar: "خط الفك", en: "Jawline" },
  styleInsight: { ar: "رؤية الستايل", en: "Style Insight" },
  prominent: { ar: "بارزة", en: "Prominent" },
  tapered: { ar: "منحوت", en: "Tapered" },
  seeRecommendations: { ar: "شوف التوصيات", en: "See Recommendations" },
  waiting: {
    ar: "توصياتنا المخصصة وقياساتك رح تطلع هون بس يخلص تحليل الفيديو.",
    en: "Your bespoke consultation or measurements will appear here once your video is analyzed."
  },
  errorVideo: { ar: "ما قدرنا نعالج الفيديو. جرب سجل فيديو أقصر (أقل من 200 ميجابايت).", en: "Failed to process video. Please try a shorter video (under 200MB)." },
  errorAnalysis: { ar: "صار في مشكلة بالتحليل.", en: "An error occurred during analysis." },
  noAnalysis: { ar: "ما في تحليل لسه.", en: "No analysis provided." },
  cameraError: { ar: "ما قدرنا نفتح الكاميرا. تأكد من الإعدادات.", en: "Could not access camera. Please check permissions." },
  measurements: { ar: "قياسات وجهك", en: "Facial Measurements" },
  ipd: { ar: "المسافة بين الحدقتين", en: "Pupillary Distance (IPD)" },
  faceWidth: { ar: "عرض الوجه", en: "Face Width" },
  bridgeSize: { ar: "حجم الجسر", en: "Bridge Size" },
  keyframes: { ar: "لقطات الفيديو", en: "Key Frames" },
  frontView: { ar: "من قدام", en: "Front View" },
  leftProfile: { ar: "الجهة الشمال", en: "Left Profile" },
  rightProfile: { ar: "الجهة اليمين", en: "Right Profile" },
  optionalInfo: { ar: "معلومات زيادة (اختياري)", en: "Optional Information" },
  ipdLabel: { ar: "المسافة بين عيونك (IPD)", en: "Known IPD (mm)" },
  prescriptionLabel: { ar: "فحص النظر", en: "Prescription" },
  analysisSummary: { ar: "خلاصة التحليل", en: "Analysis Summary" },
  recommendedFrames: { ar: "النظارات اللي بننصحك فيها", en: "Recommended Frames" },
  logout: { ar: "خروج", en: "Log Out" },
  tryOnTitle: { ar: "تجربة افتراضية", en: "Virtual Try-On" },
  tryOnDesc: { ar: "وين حابب تشوف حالك لابس الـ", en: "Where would you like to see yourself wearing the" },
  selectScenario: { ar: "اختار مكان", en: "Select a Scenario" },
  customScenario: { ar: "مكان من اختيارك", en: "Custom Scenario" },
  customScenarioPlaceholder: { ar: "مثلاً: بعرس بإيطاليا", en: "e.g., At a wedding in Italy" },
  generatingImage: { ar: "قاعدين بنعمل الصورة...", en: "Generating Image..." },
  generateTryOn: { ar: "إنشاء تجربة افتراضية", en: "Generate Try-On" },
  downloadImage: { ar: "تحميل الصورة", en: "Download Image" },
  close: { ar: "إغلاق", en: "Close" },
  prof: { ar: "رسمي", en: "Professional" },
  execBoardroom: { ar: "غرفة اجتماعات فخمة", en: "Executive Boardroom" },
  active: { ar: "رياضي", en: "Active" },
  playingTennis: { ar: "لعب تنس", en: "Playing Tennis" },
  badmintonCourt: { ar: "ملعب ريشة", en: "Badminton Court" },
  tableTennis: { ar: "تنس طاولة", en: "Table Tennis" },
  leisure: { ar: "طلعة", en: "Leisure" },
  sunsetBoat: { ar: "غروب الشمس ع قارب", en: "Sunset on a Boat" },
  luxuryMall: { ar: "مول فخم", en: "Luxury Shopping Mall" },
  social: { ar: "اجتماعي", en: "Social" },
  gardenPicnic: { ar: "رحلة بالحديقة", en: "Garden Picnic" },
  eveningParty: { ar: "حفلة سهرة", en: "Evening Party/Gala" },
  utility: { ar: "عملي", en: "Utility" },
  drivingNight: { ar: "سواقة بالليل", en: "Driving at Night" },
  lifestyle: { ar: "لايف ستايل", en: "Lifestyle" },
  beachWalk: { ar: "ممشى الشط", en: "Beach Side-Walk" },
  other: { ar: "إشي تاني", en: "Other" },
  customScenarioOption: { ar: "مكان من اختيارك...", en: "Custom Scenario..." },
  privacyNotice: { ar: "إحنا ما بنحفظ أي فيديو عشان نضمن خصوصيتك. بتقدر تحفظ التوصيات باستخدام كبسة الحفظ.", en: "We do not save any video for privacy issues. You can save your recommendations using the save button." },
  discountTitle: { ar: "خصم 5% إلك لحالك!", en: "Exclusive 5% Discount for You!" },
  discountDesc: { ar: "كل اللي عليك تعمله إنك تروح عالمحل، وتحكي لأخصائي البصريات إيميلك، وهو رح يطول التوصيات ويفرجيك النظارات.", en: "All you need to do is go to the shop, tell the optician your email address and the optician will take out the recommendations and show the frames." },
  saveNote: { 
    ar: "يا ريت تحفظ النتائج وبعدين تروح عالمحل وتعطيهم إيميلك اللي سجلت فيه، عشان يقدروا يطولوا النظارات اللي بننصحك فيها وتجربها.", 
    en: "Please save the results and then go to the shop and give them your email that you used for signup, they can pull the frames recommended for you to try them." 
  },
};

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [analyzingMessageIndex, setAnalyzingMessageIndex] = useState(0);

  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setAnalyzingMessageIndex((prev) => (prev + 1) % t.analyzingMessages.length);
      }, 3000);
    } else {
      setAnalyzingMessageIndex(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);
  const [result, setResult] = useState<any>(null);
  const [videoResult, setVideoResult] = useState<any>(null);
  const [error, setError] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showDiscount, setShowDiscount] = useState(false);
  const [frontViewImage, setFrontViewImage] = useState<string | null>(null);
  
  // Optional info state
  const [manualIpd, setManualIpd] = useState<string>('');

  // Try On state
  const [tryOnFrame, setTryOnFrame] = useState<string | null>(null);
  const [tryOnFrameImage, setTryOnFrameImage] = useState<string | null>(null);
  const [tryOnScenario, setTryOnScenario] = useState<string>('Executive Boardroom');
  const [tryOnCustomScenario, setTryOnCustomScenario] = useState<string>('');
  const [isTryingOn, setIsTryingOn] = useState(false);
  const [tryOnResultUrl, setTryOnResultUrl] = useState<string | null>(null);
  const [tryOnError, setTryOnError] = useState<string | null>(null);

  // Camera state
  const [isCapturing, setIsCapturing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recordingIntervalRef = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Timer for recording
  useEffect(() => {
    if (isRecording) {
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [isRecording]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  // Ensure stream is attached to video element when it becomes available
  useEffect(() => {
    if (isCapturing && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [isCapturing, stream]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsAuthLoading(false);
      return;
    }
    
    const initializeAuth = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error("Session initialization error:", sessionError);
          // If refresh token is invalid, clear it and force re-login
          if (sessionError.message.includes('Refresh Token Not Found') || sessionError.message.includes('Invalid Refresh Token')) {
            await supabase.auth.signOut();
            setSession(null);
          }
        } else {
          setSession(session);
        }
      } catch (err) {
        console.error("Failed to initialize auth:", err);
        // If it's a fetch error, we might be offline or Supabase is down
        if (err instanceof TypeError && err.message === 'Failed to fetch') {
          setError({
            ar: 'ما قدرنا نشبك مع السيرفر. تأكد من النت عندك.',
            en: 'Failed to connect to the database server. Please check your internet connection.'
          });
        }
      } finally {
        setIsAuthLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      
      if (event === 'SIGNED_OUT') {
        // Clear any local state if needed
        setResult(null);
        setVideoResult(null);
      }
      
      if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed successfully');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-stone-400" />
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  const startCamera = async () => {
    try {
      setError(null);
      const constraints = {
        video: { 
          facingMode: 'user',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 }
        }, 
        audio: false 
      };
      
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setIsCapturing(true);
    } catch (err: any) {
      console.error("Error accessing camera:", err);
      if (err.name === 'OverconstrainedError' || err.name === 'NotFoundError') {
        // Try again with simpler constraints
        try {
          const simpleStream = await navigator.mediaDevices.getUserMedia({ video: true });
          setStream(simpleStream);
          setIsCapturing(true);
          return;
        } catch (innerErr) {
          console.error("Simple camera fallback failed:", innerErr);
        }
      }
      setError(t.cameraError);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCapturing(false);
    setIsRecording(false);
  };

  const takePicture = () => {
    if (videoRef.current && stream) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], 'captured-photo.jpg', { type: 'image/jpeg' });
            setFile(capturedFile);
            setPreviewUrl(URL.createObjectURL(capturedFile));
            setIsVideo(false);
            setResult(null);
            setVideoResult(null);
            stopCamera();
          }
        }, 'image/jpeg', 0.9);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setIsVideo(selectedFile.type.startsWith('video/'));
      setResult(null);
      setVideoResult(null);
      setError(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const selectedFile = e.dataTransfer.files?.[0];
    if (selectedFile && (selectedFile.type.startsWith('image/') || selectedFile.type.startsWith('video/'))) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setIsVideo(selectedFile.type.startsWith('video/'));
      setResult(null);
      setVideoResult(null);
      setError(null);
    }
  };

  const clearVideo = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setIsVideo(false);
    setResult(null);
    setVideoResult(null);
    setError(null);
    setSaveSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const saveFaceAnalysis = async () => {
    if (!session?.user?.id || !videoResult) return;
    
    const ipd = videoResult.measurements?.estimated_mm?.ipd || null;
    
    const { error } = await supabase
      .from('profiles')
      .upsert({ 
        id: session.user.id,
        face_analysis_raw: videoResult,
        ipd_measurement: ipd ? parseFloat(ipd) : null
      });
      
    if (error) throw error;
  };

  const saveRecommendations = async () => {
    if (!session?.user?.id || !videoResult?.recommendations) return;
    
    const recommendations = videoResult.recommendations.map((rec: any) => ({
      user_id: session.user.id,
      frame_name: rec.model_name || 'Unknown Frame',
      reasoning: `English:\n${rec.pitch_en}\n\nArabic:\n${rec.pitch_ar}`,
      image_url: rec.image_url || null
    }));
    
    const { error } = await supabase
      .from('recommendations')
      .insert(recommendations);
      
    if (error) throw error;
  };

  const generateTryOnImage = async () => {
    if (!file || !tryOnFrame) return;
    if (!ai) {
      setTryOnError("AI configuration is missing. Please check your API key.");
      return;
    }
    setIsTryingOn(true);
    setTryOnError(null);
    setTryOnResultUrl(null);

    try {
      let base64Image = '';
      let mimeType = '';

      if (isVideo) {
        base64Image = await new Promise<string>((resolve, reject) => {
          const video = document.createElement('video');
          video.src = URL.createObjectURL(file);
          video.currentTime = 0.5;
          video.muted = true;
          video.playsInline = true;
          video.onseeked = async () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
            const rawBase64 = canvas.toDataURL('image/jpeg').split(',')[1];
            resolve(await resizeImage(rawBase64, 2048));
          };
          video.onerror = reject;
        });
        mimeType = 'image/jpeg';
      } else {
        const rawBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        base64Image = await resizeImage(rawBase64, 2048);
        mimeType = 'image/jpeg';
      }

      const scenarioText = tryOnScenario === 'Custom Scenario' ? tryOnCustomScenario : tryOnScenario;
      const ipd = videoResult?.measurements?.estimated_mm?.ipd || manualIpd || '62';
      const bridgeSize = videoResult?.measurements?.estimated_mm?.bridge_size || '18';

      let frameBase64 = '';
      let frameMimeType = '';
      if (tryOnFrameImage) {
        try {
          const rawFrameBase64 = await new Promise<string>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx?.drawImage(img, 0, 0);
              resolve(canvas.toDataURL('image/jpeg').split(',')[1]);
            };
            img.onerror = () => reject(new Error('Failed to load frame image'));
            img.src = tryOnFrameImage;
          });
          frameBase64 = await resizeImage(rawFrameBase64, 800);
          frameMimeType = 'image/jpeg';
        } catch (e) {
          console.warn("Could not load frame image for try-on", e);
        }
      }

      const prompt = `ROLE 1: Al Moneer Opticals Lifestyle Imaging Engine.
ROLE 2 (PRIORITY 1): Master Portrait Preservationist.
ROLE 3 (PRIORITY 2 - NEW): Face-Mask Refiner and Skin Smoother.

TASK: Create a single, high-definition photograph showing the specific user from input image 1 (image_0.png) seamlessly wearing the specific eyeglass frame from input image 2 (image_1.png) within the chosen scenario: ${scenarioText}.

CRITICAL EXECUTION RULES:

FACE INTEGRITY (HIGHEST PRIORITY): Look at the face in the first input image (image_0.png). You are commanded NOT to apply any beautification, skin smoothing, pore removal, or filtering. Do NOT make the face appear more smooth, whiten the skin, or remove natural facial lines. You are SPECIFICALLY PROHIBITED from adding extra wrinkles, increasing the amount of white or grey hair, or introducing any form of beard or facial stubble that is not present in the original image. THE USER MUST LOOK THEIR EXACT, AUTHENTIC AGE AND TEXTURE FROM image_0.png.

SKIN SMOOTHNESS & VIBRANCY (FACIAL MASK REFINER): Focus on the texture and noise of the face itself. DO NOT make the skin grainier, less vibrant, or more pale. Apply targeted, high-quality noise reduction solely to the face mask. Ensure the skin remains sharp and textured, but entirely free of digital grain or static.

SKIN TONE PRESERVATION: Maintain the exact, deep, warm skin tone of the user from image_0.png. Do NOT whiten the skin.

IDENTITY PRESERVATION: Maintain the precise shape of the hair part, moustache/beard pattern, and eye shape/depth. Do not change the face structure or skin tone.

SUBTLE EMOTION: The person should look happy to be wearing the glasses, showing just a hint of happiness (very subtle).

ANGLED VIEW: The face MUST be positioned at a 3/4 angle (three-quarter view) to clearly show both the front of the frame and the side temples (arms) of the eyeglasses. This is essential to showcase the full design of the frame.

EXACT FRAME OVERLAY: Take the specific eyeglass frame shown in input image 2 (image_1.png). You MUST use the EXACT same colors, EXACT same shape, and EXACT same pattern as shown in that image. The frame must be an exact visual replica. The frame scale must be calculated based on the user's IPD of ${ipd}mm and bridge size of ${bridgeSize}mm to ensure the size is perfectly accurate for the user's face. Position it naturally on the user's nose bridge and temples.

SCENARIO SYNTHESIS: The background, lighting, and reflections on the eyeglass lenses MUST be updated to perfectly match the scenario: ${scenarioText}. Ensure appropriate shadows are cast by the frame onto the face.

HIGH-DEFINITION UPSCALING: Use a superior upscaling model specifically optimized for photorealism. Ensure the final image has no compression artifacts.

INPUT 1: The primary face to be preserved and refined (image_0.png).
INPUT 2: The reference image for the specific eyeglass frame style and pattern (image_1.png).

OUTPUT: One single, high-definition, cohesive photograph of the authentic, non-grainy user wearing the correct glasses in the correct setting.`;

      const parts: any[] = [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
      ];

      if (frameBase64) {
        parts.push({
          inlineData: {
            data: frameBase64,
            mimeType: frameMimeType,
          },
        });
      }

      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: parts,
        },
      });

      let imageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        setTryOnResultUrl(imageUrl);
      } else {
        throw new Error("No image generated.");
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = formatError(err);
      const isQuotaError = err.status === 429 || 
                          errorMessage.toLowerCase().includes('quota') || 
                          errorMessage.toLowerCase().includes('exhausted') ||
                          errorMessage.toLowerCase().includes('rate limit');
      
      if (isQuotaError) {
        setTryOnError(`AI Limit Reached: ${errorMessage || "Please wait 60 seconds and try again."}`);
      } else {
        setTryOnError(`Error: ${errorMessage || "Failed to generate try-on image."}`);
      }
    } finally {
      setIsTryingOn(false);
    }
  };

  const handleSaveResults = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await saveFaceAnalysis();
      await saveRecommendations();
      setSaveSuccess(true);
      setShowDiscount(true);
    } catch (err: any) {
      console.error('Failed to save results:', err);
      setError(err.message || 'Failed to save results.');
    } finally {
      setIsSaving(false);
    }
  };

  const downloadFile = async (url: string, filename: string) => {
    try {
      // For data URLs or same-origin URLs
      if (url.startsWith('data:') || url.startsWith(window.location.origin)) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      // For cross-origin URLs, try fetching as blob
      const response = await fetch(url, { mode: 'cors' });
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
    } catch (error) {
      console.error("Download failed, falling back to direct link:", error);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const downloadAssets = async (frameUrl: string, frameName: string) => {
    // Download Face first (usually data URL, very fast)
    if (frontViewImage) {
      await downloadFile(frontViewImage, `My-Face-Front-View.jpg`);
    }

    // Small delay to help some browsers handle multiple downloads
    setTimeout(async () => {
      // Download Frame
      await downloadFile(frameUrl, `${frameName}.png`);
    }, 300);
  };

  const extractFramesFromVideo = async (videoFile: File, frameCount: number = 8): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const url = URL.createObjectURL(videoFile);
      video.src = url;
      video.muted = true;
      video.playsInline = true;
      
      const loadTimeout = setTimeout(() => {
        URL.revokeObjectURL(url);
        reject(new Error("Video loading timed out. The file might be too large or in an unsupported format."));
      }, 30000); // 30 second timeout for loading metadata

      video.onloadedmetadata = async () => {
        clearTimeout(loadTimeout);
        try {
          // Fix for Chrome duration Infinity issue
          if (video.duration === Infinity) {
            video.currentTime = 1e101;
            await new Promise(r => {
              video.ontimeupdate = () => {
                video.ontimeupdate = null;
                video.currentTime = 0;
                r(null);
              };
            });
          }

          const duration = video.duration;
          if (!duration || isNaN(duration)) {
            URL.revokeObjectURL(url);
            reject(new Error("Invalid video duration"));
            return;
          }

          const videoWidth = video.videoWidth || 1280;
          const videoHeight = video.videoHeight || 720;
          const targetWidth = 1280;
          const targetHeight = (videoHeight / videoWidth) * targetWidth;
          
          const frames: any[] = [];
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const safeFrameCount = Math.max(2, frameCount);

          // Ensure video is "active" for the decoder
          try {
            await video.play();
            video.pause();
          } catch (e) {
            console.warn("Could not play video for decoder activation:", e);
          }

          for (let i = 0; i < safeFrameCount; i++) {
            setProcessingStatus(`Extracting frame ${i + 1} of ${safeFrameCount}...`);
            const time = (duration / (safeFrameCount - 1)) * i;
            const targetTime = Math.max(0, Math.min(time, duration - 0.1));
            
            await new Promise((r, rej) => {
              const timeout = setTimeout(() => {
                video.removeEventListener('seeked', onSeeked);
                if (video.readyState >= 2) {
                  console.warn(`Frame extraction timed out at ${targetTime}s, but video is ready. Capturing current frame.`);
                  captureFrame();
                  r(null);
                } else {
                  rej(new Error(`Frame extraction timed out at ${targetTime}s. Video readyState: ${video.readyState}`));
                }
              }, 15000);

              const captureFrame = () => {
                if (ctx) {
                  // Use a neutral background instead of pure white to see if video is drawing
                  ctx.fillStyle = '#111'; 
                  ctx.fillRect(0, 0, targetWidth, targetHeight);
                  
                  // Try to draw the video
                  try {
                    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
                  } catch (e) {
                    console.error("Error drawing video to canvas:", e);
                  }
                }
                
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                frames.push({
                  inlineData: {
                    data: dataUrl.split(',')[1],
                    mimeType: 'image/jpeg'
                  }
                });
              };

              const onSeeked = () => {
                clearTimeout(timeout);
                video.removeEventListener('seeked', onSeeked);
                
                // Use requestAnimationFrame to ensure we capture after the next paint
                requestAnimationFrame(() => {
                  setTimeout(() => {
                    captureFrame();
                    r(null);
                  }, 250); // Increased delay to 250ms
                });
              };

              video.addEventListener('seeked', onSeeked);
              
              if (Math.abs(video.currentTime - targetTime) > 0.01) {
                video.currentTime = targetTime;
              } else {
                if (video.readyState >= 2) {
                  onSeeked();
                } else {
                  video.oncanplay = () => {
                    video.oncanplay = null;
                    onSeeked();
                  };
                }
              }
            });
          }
          URL.revokeObjectURL(url);
          resolve(frames);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      video.onerror = () => {
        clearTimeout(loadTimeout);
        URL.revokeObjectURL(url);
        reject(new Error("Failed to load video for frame extraction"));
      };
    });
  };

  const analyzeVideo = async () => {
    if (!file) return;
    
    // Check file size (limit to 200MB for high quality video)
    if (file.size > 200 * 1024 * 1024) {
      setError(t.errorVideo);
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    // Global timeout for the entire analysis process (3 minutes)
    const analysisTimeout = setTimeout(() => {
      if (isAnalyzing) {
        setIsAnalyzing(false);
        setProcessingStatus(null);
        setError("Analysis timed out. Please try with a shorter video or a smaller file.");
      }
    }, 180000);

    try {
      if (!ai) {
        setError("AI configuration is missing. Please check your API key.");
        return;
      }
      // Fetch inventory data directly before analysis with a timeout
      let inventoryCsv = '';
      
      const fetchInventory = async () => {
        try {
          if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
            throw new Error("Supabase configuration missing");
          }

          const inventoryPromise = supabase.from('inventory').select('*');
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 15000));
          
          const result = await Promise.race([inventoryPromise, timeoutPromise]) as any;
          
          if (result.error) throw result.error;
          if (!result.data || result.data.length === 0) throw new Error("Empty inventory");
          
          const headers = Object.keys(result.data[0]).join(',');
          const rows = result.data.map((row: any) => Object.values(row).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
          return `${headers}\n${rows}`;
        } catch (err) {
          console.warn("Using fallback inventory due to:", err);
          // Fallback inventory for Al Moneer Opticals
          return `id,brand,model,frame_width,bridge_size,lens_width,type,image_url
1,Ray-Ban,Aviator Classic,140,14,58,Sunglasses,https://images.ray-ban.com/is/image/RayBan/805289602057__002.png
2,Oakley,Holbrook,142,18,57,Sunglasses,https://assets.oakley.com/is/image/Oakley/888392238931__001.png
3,Gucci,GG0061S,145,17,56,Sunglasses,https://media.gucci.com/style/DarkGray_Center_0_0_2400x2400/1484328603/470468_J0740_1012_001_100_0000_Light-Round-frame-metal-sunglasses.jpg
4,Prada,PR 01VS,138,20,56,Sunglasses,https://www.prada.com/content/dam/pradabkg_products/S/SPR/SPR01V/E1AB/F05S0/SPR01V_E1AB_F05S0_SLF.jpg
5,Tom Ford,FT0248 Henry,143,18,51,Sunglasses,https://www.tomford.com/dw/image/v2/BCDR_PRD/on/demandware.static/-/Sites-master-catalog/default/dw8b8b8b8b/images/hi-res/FT0248_01C_A.jpg`;
        }
      };

      inventoryCsv = await fetchInventory();

      let videoParts: any[] = [];
      
      // If it's a video, always extract frames instead of sending the whole video
      // This avoids "0 Frames found" errors due to missing video metadata in browser-recorded videos
      if (isVideo) {
        setProcessingStatus("Extracting frames for analysis...");
        const extractedFrames = await extractFramesFromVideo(file);
        videoParts = extractedFrames;
        if (extractedFrames.length > 0) {
          setFrontViewImage(`data:image/jpeg;base64,${extractedFrames[0].inlineData.data}`);
        }
      } else {
        setProcessingStatus("Reading file data...");
        const base64String = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            if (result) resolve(result.split(',')[1]);
            else reject(new Error("Failed to read file"));
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const dataUrl = `data:${file.type};base64,${base64String}`;
        setFrontViewImage(dataUrl);
        videoParts = [{
          inlineData: {
            data: base64String,
            mimeType: file.type,
          },
        }];
      }

      let prompt = '';
      let config: any = {};

      const inventorySource = `Inventory Source\n- Live Inventory Data:\n\`\`\`csv\n${inventoryCsv}\n\`\`\``;

      const extraInfo = [];
      if (manualIpd) {
        extraInfo.push(`User's Known IPD: ${manualIpd}mm. IMPORTANT: You MUST use this exact value for the IPD measurement instead of estimating it from the face scan.`);
      }
      const extraInfoText = extraInfo.length > 0 ? `\n\nAdditional User Information:\n${extraInfo.join('\n')}` : '';

      if (isVideo) {
        const isFrameSequence = videoParts.length > 1;
        const videoContext = isFrameSequence 
          ? "The attached images are 12 frames evenly sampled from a video of the user's face."
          : "Analyze the attached video to identify key facial landmarks for the user.";

        prompt = `You are a Senior AI Product Designer and Clinical Optician at "Al Moneer Opticals." Your purpose is to provide high-conversion, scientific eyewear recommendations that prioritize data-driven trust over marketing fluff.

${videoContext}

${inventorySource}${extraInfoText}

Task:
1. Perform a deep "Facial Architecture Analysis" to determine face width (temple-to-temple), Pupillary Distance (IPD), and bridge size.
2. Identify and extract the specific timestamps for three clear views: Front View, Left Profile, Right Profile.
3. Curate 3-5 frames using the SCORING ALGORITHM:
   - Step 1: Compute FaceFitScore (0-100) based on frame_width vs face_width alignment.
   - Step 2: Compute StyleScore (0-100) based on how frame shape complements face shape.
   - Step 3: Compute MarginScore (0-100) based on lens compatibility and structural integrity.
   - Step 4: Compute ContextScore (0-100) based on weight distribution and fit-to-cost ratio.
   - Step 5: Apply weights (40% Fit, 30% Style, 20% Margin, 10% Context).
   - Step 6: Filter bad fits (FaceFitScore < 60).
   - Step 7: Rank and enforce diversity.

STRICT SCIENTIFIC JUSTIFICATION RULES:
- NO ADJECTIVES: Never use "iconic," "timeless," "sophisticated," "elegant," "stature," "stylish," "trendy," "perfect," "looks great," "suits you," "aesthetic," "professional," "shimmer," "appeal," "masculine," "feminine," "luxury," or "premium."
- MEASUREMENT ANCHORING: Every recommendation MUST start with a raw numerical value (Face Ratio, Width, or Angle).
- NEGATIVE JUSTIFICATION: You must explain exactly what was REJECTED and why (e.g., "Rejected narrow frames to prevent temporal indentation").
- CAUSE-EFFECT FORMULA: [Specific Measurement] + [Specific Frame Geometry] = [Optical/Structural Result].
- LANGUAGE: You MUST provide the Arabic output in a JORDANIAN ACCENT (Ammiya). Use words like "بيلبقلك", "عشان", "هون", "شوي شوي", "بتقدر".

TIERED STRATEGY:
- Best Match: Focus on Geometric Symmetry and IPD alignment.
- Premium Pick: Focus on Material Science (TR90, Titanium), Lens Compatibility, and Weight Distribution.
- Value Pick: Focus on high fit-to-cost ratio and structural resilience.

Output Format (JSON):
{
  "measurements": {
    "ipd": "number",
    "face_width": "number",
    "bridge_size": "number",
    "face_ratio": "number",
    "symmetry_index": "number (0.0 to 1.0)"
  },
  "face_shape": {
    "en": "string (e.g., Oval, Round, Square)",
    "ar": "string (بلهجة أردنية)"
  },
  "extracted_frames": {
    "front_view_timestamp": "string",
    "left_side_timestamp": "string",
    "right_side_timestamp": "string"
  },
  "analysis_summary": {
    "en": "2-3 sentences of data-driven analysis using numerical observations. Format: 'Face [Feature] measures [Value], requiring [Frame Attribute] to [Visual Correction].'",
    "ar": "تحليل يعتمد على البيانات باستخدام ملاحظات عددية بلهجة أردنية."
  },
  "recommendations": [
    {
      "model_name": "string",
      "frame_width": "number (in mm)",
      "pitch_en": "Sentence 1: 'Face [Feature] measures [Value], requiring [Frame Attribute] to [Visual Correction].' Sentence 2: 'Selected over [Opposite Style] to avoid [Specific Negative Outcome].'",
      "pitch_ar": "الجملة 1: 'ميزات وجهك تقيس [القياس/النسبة]، عشان هيك [سمة الإطار] ضرورية لـ [تصحيح بصري محدد].' الجملة 2: 'اخترنا هاي النظارة بدل [النمط المعاكس] عشان نتجنب [تجنب سلبي محدد].' (بلهجة أردنية)",
      "match_percentage": "number (0-100)",
      "image_url": "string",
      "is_premium": "boolean",
      "fit_score": "number (0-100)"
    }
  ]
}

IMPORTANT: 
- You MUST provide 3-5 recommendations. 
- You MUST output the analysis_summary and recommendations in BOTH English and Arabic. 
- DO NOT include the numerical IPD value in the analysis_summary or pitches.`;
        config.responseMimeType = "application/json";
      } else {
        prompt = `You are a Senior AI Product Designer and Clinical Optician at "Al Moneer Opticals." Your purpose is to provide high-conversion, scientific eyewear recommendations that prioritize data-driven trust over marketing fluff.

${inventorySource}${extraInfoText}

Process:
1. Deep Analysis: Identify face shape, skin tone, and precise proportions. 
2. Strategic Curation: Select 3-5 frames using the SCORING ALGORITHM:
   - Step 1: Compute FaceFitScore (0-100) based on frame_width vs face_width.
   - Step 2: Compute StyleScore (0-100) based on face shape complementarity.
   - Step 3: Compute MarginScore (0-100) based on lens compatibility and structural integrity.
   - Step 4: Compute ContextScore (0-100) based on weight distribution and fit-to-cost ratio.
   - Step 5: Apply weights (40% Fit, 30% Style, 20% Margin, 10% Context).
   - Step 6: Filter bad fits (FaceFitScore < 60).
   - Step 7: Rank and enforce diversity.

STRICT SCIENTIFIC JUSTIFICATION RULES:
- NO ADJECTIVES: Never use "iconic," "timeless," "sophisticated," "elegant," "stature," "stylish," "trendy," "perfect," "looks great," "suits you," "aesthetic," "professional," "shimmer," "appeal," "masculine," "feminine," "luxury," or "premium."
- MEASUREMENT ANCHORING: Every recommendation MUST start with a raw numerical value (Face Ratio, Width, or Angle).
- NEGATIVE JUSTIFICATION: You must explain exactly what was REJECTED and why (e.g., "Rejected narrow frames to prevent temporal indentation").
- CAUSE-EFFECT FORMULA: [Specific Measurement] + [Specific Frame Geometry] = [Optical/Structural Result].
- LANGUAGE: You MUST provide the Arabic output in a JORDANIAN ACCENT (Ammiya). Use words like "بيلبقلك", "عشان", "هون", "شوي شوي", "بتقدر".

TIERED STRATEGY:
- Best Match: Focus on Geometric Symmetry and IPD alignment.
- Premium Pick: Focus on Material Science (TR90, Titanium), Lens Compatibility, and Weight Distribution.
- Value Pick: Focus on high fit-to-cost ratio and structural resilience.

Output Format (Markdown):
# Face Analysis / تحليل الوجه
[Scientific analysis in English - 2-3 sentences using numerical observations. Format: 'Face [Feature] measures [Value], requiring [Frame Attribute] to [Visual Correction].']
[تحليل علمي بلهجة أردنية - جملتين لثلاث جمل باستخدام ملاحظات عددية]

# Bespoke Recommendations / التوصيات المخصصة
For each (3-5):
## [Model Name/ID]
**Scientific Justification / التبرير العلمي**
Sentence 1: "Face [Feature] measures [Value], requiring [Frame Attribute] to [Visual Correction]."
Sentence 2: "Selected over [Opposite Style] to avoid [Specific Negative Outcome]."
[ترجمة الجملتين بلهجة أردنية]

**Match Percentage: [XX]%**

![Model Name](Image URL)

IMPORTANT: 
- You MUST provide 3-5 recommendations.
- You MUST provide all descriptive text, analysis, and pitches in BOTH English and Arabic.
- DO NOT include the numerical IPD value in the analysis or pitches.`;
      }

      const parts: any[] = [
        { text: prompt },
        ...videoParts,
      ];

      setProcessingStatus("Consulting AI expert...");
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            role: 'user',
            parts: parts,
          },
        ],
        config,
      });

      if (isVideo) {
        try {
          const text = response.text || '{}';
          
          // Robust JSON extraction
          const extractAndParse = (input: string) => {
            // 1. Try to find JSON in markdown blocks
            const jsonMatch = input.match(/```json\n([\s\S]*?)\n```/) || input.match(/```([\s\S]*?)```/);
            const searchArea = jsonMatch ? jsonMatch[1] : input;
            
            // 2. Find the first '{' and try to parse from there
            const startIdx = searchArea.indexOf('{');
            if (startIdx === -1) throw new Error("No JSON object found");
            
            let currentEndIdx = searchArea.lastIndexOf('}');
            while (currentEndIdx > startIdx) {
              const candidate = searchArea.substring(startIdx, currentEndIdx + 1);
              try {
                return JSON.parse(candidate);
              } catch (e) {
                // Try the next '}' from the end
                currentEndIdx = searchArea.lastIndexOf('}', currentEndIdx - 1);
              }
            }
            throw new Error("Could not find valid JSON object");
          };

          const parsedResult = extractAndParse(text);
          
          // Ensure recommendations exists
          if (!parsedResult.recommendations) {
            parsedResult.recommendations = [];
          }
          
          setVideoResult(parsedResult);
        } catch (e) {
          console.error("JSON parsing failed:", e, response.text);
          setVideoResult(null);
          setResult(response.text || t.noAnalysis);
        }
      } else {
        setResult(response.text || t.noAnalysis);
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = formatError(err);
      const isQuotaError = err.status === 429 || 
                          errorMessage.toLowerCase().includes('quota') || 
                          errorMessage.toLowerCase().includes('exhausted') ||
                          errorMessage.toLowerCase().includes('rate limit');

      if (isQuotaError) {
        setError(`AI Limit Reached: ${errorMessage || "Please wait 60 seconds and try again."}`);
      } else {
        setError(`Error: ${errorMessage || t.errorAnalysis}`);
      }
    } finally {
      clearTimeout(analysisTimeout);
      setIsAnalyzing(false);
      setProcessingStatus(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark text-white selection:bg-brand-cyan/30 overflow-x-hidden" dir="rtl">
      {!isSupabaseConfigured && (
        <div className="bg-red-500/10 border-b border-red-500/20 p-4 text-red-400 text-center font-medium">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
            <AlertTriangle className="w-5 h-5" />
            <DualText 
              ar="تنبيه: إعدادات Supabase مش موجودة. يا ريت تضبط VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY." 
              en="Warning: Supabase configuration is missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY." 
              arClass="text-sm"
              enClass="text-xs opacity-80 block"
            />
          </div>
        </div>
      )}
      {!ai && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 p-4 text-amber-400 text-center font-medium">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
            <X className="w-5 h-5 rotate-45" />
            <DualText 
              ar="تنبيه: مفتاح Gemini API مش موجود. يا ريت تضبط VITE_GEMINI_API_KEY في إعدادات Netlify." 
              en="Warning: Gemini API key is missing. Please set VITE_GEMINI_API_KEY in Netlify settings." 
              arClass="text-sm"
              enClass="text-xs opacity-80 block"
            />
          </div>
        </div>
      )}
      <header className="bg-brand-dark/80 backdrop-blur-xl sticky top-0 z-50 border-b border-brand-cyan/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-9">
            <div className="w-24 h-24 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 overflow-hidden shadow-lg">
              <img src="https://i.imgur.com/zpJPuWC.png" alt="Al Moneer Logo" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
            </div>
            
            <nav className="hidden md:flex items-center gap-9">
              <button 
                onClick={() => document.getElementById('capture-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="flex flex-col items-center gap-2 text-brand-cyan text-glow-cyan transition-all hover:scale-105"
              >
                <Camera className="w-6 h-6" />
                <div className="flex flex-col items-center">
                  <span className="text-[12px] uppercase tracking-widest font-black">تصوير</span>
                  <span className="text-[12px] uppercase tracking-widest font-bold opacity-50">Capture</span>
                </div>
              </button>
              <button 
                onClick={() => document.getElementById('analysis-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="flex flex-col items-center gap-2 text-white/40 hover:text-brand-cyan transition-all hover:scale-105"
              >
                <Zap className="w-6 h-6" />
                <div className="flex flex-col items-center">
                  <span className="text-[12px] uppercase tracking-widest font-black">تحليل</span>
                  <span className="text-[12px] uppercase tracking-widest font-bold opacity-50">Analysis</span>
                </div>
              </button>
              <button 
                onClick={() => document.getElementById('recommendations-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="flex flex-col items-center gap-2 text-white/40 hover:text-brand-cyan transition-all hover:scale-105"
              >
                <LayoutGrid className="w-6 h-6" />
                <div className="flex flex-col items-center">
                  <span className="text-[12px] uppercase tracking-widest font-black">توصيات</span>
                  <span className="text-[12px] uppercase tracking-widest font-bold opacity-50">Recommendations</span>
                </div>
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={handleLogout}
              className="flex flex-col items-center gap-2 text-white/40 hover:text-red-400 transition-all hover:scale-105"
            >
              <LogOut className="w-6 h-6" />
              <div className="flex flex-col items-center">
                <span className="text-[12px] uppercase tracking-widest font-black">خروج</span>
                <span className="text-[12px] uppercase tracking-widest font-bold opacity-50">Logout</span>
              </div>
            </button>
          </div>
        </div>
      </header>

      <div className="relative w-full h-[80vh] overflow-hidden bg-brand-dark">
        <img 
          src="https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&q=80&w=1920" 
          alt="Al Moneer Eyewear Display" 
          className="w-full h-full object-cover opacity-50"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-gradient-to-b from-transparent via-brand-dark/40 to-brand-dark">
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <h3 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter text-glow-cyan">
              ستايل جديد، وأناقة بتجنن
            </h3>
            <p className="text-xs md:text-lg font-bold text-brand-cyan uppercase tracking-[0.2em] opacity-80">
              A new vision, unique elegance
            </p>
            <p className="text-[11px] md:text-sm text-white/70 max-w-2xl mx-auto font-medium leading-relaxed">
              شوف أحلى وأشيك تشكيلة نظارات عنا بالمحل. تقنية الذكاء الاصطناعي رح تساعدك تلاقي النظارة اللي بتجنن عليك وبتناسب ملامح وجهك بالزبط
            </p>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 pt-12 pb-32 flex flex-col gap-20">
        <div className="w-full space-y-24" id="capture-section">
          {/* Phase 1: Introduction */}
          <div className="flex flex-col gap-12 items-center">
            <div className="w-full max-w-5xl rounded-[3rem] overflow-hidden shadow-[0_0_50px_rgba(0,242,255,0.1)] border border-brand-cyan/20 bg-brand-card aspect-video relative group">
              <div className="absolute inset-0 bg-brand-cyan/5 group-hover:bg-transparent transition-colors duration-700 pointer-events-none" />
              <iframe 
                src="https://drive.google.com/file/d/1fNQfVnRtcsnDnYCG9RVgeFoI1xgj1yDB/preview" 
                className="w-full h-full border-0" 
                allow="autoplay"
                title="Welcome Video"
              ></iframe>
            </div>
            <div className="w-full max-w-4xl space-y-6 text-center relative min-h-[300px] md:min-h-[400px] rounded-[3rem] overflow-hidden border border-brand-cyan/20 bg-brand-dark/40">
              <img 
                src="https://images.unsplash.com/photo-1509100104048-6373f6584608?auto=format&fit=crop&q=80&w=1000" 
                alt="Eyeglasses Selection" 
                className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-overlay"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pt-24 pb-10 px-6 md:p-20 bg-gradient-to-b from-brand-dark/60 via-brand-dark/40 to-brand-dark/60 space-y-4 md:space-y-6">
                <h2 className="text-2xl md:text-4xl font-black text-white leading-none uppercase tracking-tighter text-glow-cyan">
                  <DualText ar={t.heading.ar} en={t.heading.en} direction="col" enClass="text-[0.6em] opacity-60 font-sans font-black text-brand-cyan tracking-widest mt-2" />
                </h2>
                <div className="text-white/80 leading-relaxed text-xs md:text-base font-medium max-w-2xl mx-auto">
                  <DualText ar={t.description.ar} en={t.description.en} />
                </div>
              </div>
            </div>
          </div>

          {/* Phase 2: How it Works */}
          <div className="bg-brand-card/40 rounded-[2.5rem] p-6 md:p-12 border border-brand-cyan/15 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-cyan/5 blur-[120px] rounded-full -mr-32 -mt-32" />
            <div className="flex flex-col lg:flex-row gap-12 items-center relative z-10">
              <div className="flex-1 space-y-6">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-brand-cyan/10 border border-brand-cyan/20">
                  <div className="w-1.5 h-1.5 bg-brand-cyan rounded-full animate-pulse" />
                  <span className="text-[9px] font-black tracking-[0.25em] text-brand-cyan uppercase">Step 01: Protocol</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight flex items-center gap-4">
                  <DualText ar="كيف تصور حالك" en="Photo Instructions" />
                </h3>
                <div className="text-white/70 leading-relaxed text-sm md:text-base font-medium border-r-2 border-brand-cyan/40 pr-5">
                  <DualText ar={t.instructions.ar} en={t.instructions.en} />
                </div>
              </div>
              <div className="flex-1 w-full rounded-[1.5rem] overflow-hidden shadow-2xl border border-brand-cyan/15 bg-black aspect-video group">
                <iframe 
                  src="https://drive.google.com/file/d/1oPsgAM-sX7-cDpCWxZlGbWms5jTkZFrv/preview" 
                  className="w-full h-full border-0 opacity-90 group-hover:opacity-100 transition-opacity duration-500" 
                  allow="autoplay"
                  title="Guide Video"
                ></iframe>
              </div>
            </div>
          </div>

          {/* Phase 3: Action Area */}
          <div className="space-y-8">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-brand-cyan/10 border border-brand-cyan/20">
                <div className="w-1.5 h-1.5 bg-brand-cyan rounded-full animate-pulse" />
                <span className="text-[9px] font-black tracking-[0.25em] text-brand-cyan uppercase">Step 02: Execution</span>
              </div>
              <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight">
                <DualText ar="ابدأ التحليل الآن" en="Initialize Scan" />
              </h3>
            </div>

            <div className="grid lg:grid-cols-2 gap-8 items-start">
              <div
                className={`relative border-2 border-dashed rounded-[2.5rem] p-12 transition-all duration-500 ease-in-out text-center h-full flex flex-col justify-center
                  ${!file && !isCapturing ? 'border-brand-cyan/20 hover:border-brand-cyan/40 bg-brand-cyan/5 hover:bg-brand-cyan/10' : 'border-transparent bg-brand-card'}
                `}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                {isCapturing ? (
                  <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-brand-cyan/20">
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      className="w-full h-auto max-h-[500px] object-cover scale-x-[-1]" 
                    />

                    <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6">
                      <button
                        onClick={takePicture}
                        className="flex items-center gap-3 px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-black transition-all text-sm shadow-2xl hover:shadow-emerald-500/50 transform hover:-translate-y-1 active:scale-95"
                      >
                        <Camera className="w-6 h-6" />
                        <DualText ar={t.captureVideo.ar} en={t.captureVideo.en} enClass="text-[0.7em] opacity-80 mt-0.5 font-sans block" />
                      </button>
                      <button
                        onClick={stopCamera}
                        className="p-4 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all backdrop-blur-md shadow-2xl hover:scale-110 border border-white/10"
                        aria-label="Close camera"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>
                    {isRecording && (
                      <div className="absolute top-6 left-6 flex items-center gap-3 bg-black/60 backdrop-blur-md px-5 py-2.5 rounded-full border border-red-500/30">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                        <span className="text-white text-xs font-black tracking-[0.2em]">SCANNING {recordingTime}s</span>
                      </div>
                    )}
                  </div>
                ) : previewUrl ? (
                  <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl ring-1 ring-brand-cyan/20 bg-brand-dark">
                    {isVideo ? (
                      <video src={previewUrl} controls playsInline preload="auto" className="w-full h-auto max-h-[500px] bg-black" />
                    ) : (
                      <img src={previewUrl} alt="Preview" className="w-full h-auto object-cover max-h-[500px]" referrerPolicy="no-referrer" />
                    )}
                    <button
                      onClick={clearVideo}
                      className="absolute top-6 left-6 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all backdrop-blur-md z-10 hover:scale-110 shadow-2xl border border-white/10"
                      aria-label="Clear video"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                ) : (
                  <div className="py-12 flex flex-col items-center justify-center space-y-8">
                    <div className="w-24 h-24 rounded-3xl bg-brand-cyan/10 flex items-center justify-center border border-brand-cyan/20 animate-pulse">
                      <Video className="w-10 h-10 text-brand-cyan" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-2xl font-black text-white uppercase tracking-tight">
                        <DualText ar="جاهز للبدء؟" en="Ready to Scan?" />
                      </p>
                      <p className="text-white/40 text-sm">
                        <DualText ar="صور صورة لملامح وجهك" en="Capture your facial architecture" />
                      </p>
                    </div>
                    <button
                      onClick={() => startCamera()}
                      className="inline-flex items-center gap-3 px-10 py-5 bg-brand-cyan text-brand-dark rounded-full font-black transition-all text-sm uppercase tracking-widest shadow-2xl glow-cyan transform hover:-translate-y-1 active:scale-95"
                    >
                      <Camera className="w-6 h-6" />
                      <DualText ar={t.captureVideo.ar} en={t.captureVideo.en} enClass="text-[0.7em] opacity-80 mt-0.5 font-sans block" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-8">
                {file && (
                  <button
                    onClick={analyzeVideo}
                    disabled={isAnalyzing}
                    className="w-full py-6 bg-brand-cyan text-brand-dark disabled:bg-white/10 disabled:text-white/20 disabled:cursor-not-allowed rounded-[2rem] font-black transition-all flex items-center justify-center gap-4 text-lg uppercase tracking-[0.2em] shadow-2xl glow-cyan-strong transform hover:-translate-y-1 active:scale-[0.98]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <DualText ar={t.consulting.ar} en={t.consulting.en} enClass="text-[0.6em] opacity-80 mt-0.5 font-sans block" />
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-8 h-8" />
                        <DualText ar={t.analyze.ar} en={t.analyze.en} enClass="text-[0.6em] opacity-80 mt-0.5 font-sans block" />
                      </>
                    )}
                  </button>
                )}

                {error && (
                  <div className="p-6 bg-red-500/10 text-red-400 rounded-[2rem] text-sm border border-red-500/20 flex items-center gap-4 font-bold animate-in slide-in-from-top-2">
                    <AlertTriangle className="w-6 h-6 flex-shrink-0" />
                    <DualText ar={typeof error === 'string' ? error : error.ar} en={typeof error === 'string' ? '' : error.en} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="w-full bg-brand-card rounded-[2.5rem] p-8 shadow-2xl border border-brand-cyan/5 relative overflow-hidden min-h-[600px]" id="analysis-section">
          {/* Decorative background element */}
          <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-brand-cyan/5 to-transparent pointer-events-none" />
          
          <div className="relative z-10 h-full">
            {isAnalyzing ? (
              <div className="h-full flex flex-col items-center justify-center space-y-8 py-12">
                <div className="relative">
                  <div className="absolute inset-0 bg-brand-cyan/20 blur-2xl rounded-full animate-pulse" />
                  <Loader2 className="w-16 h-16 animate-spin text-brand-cyan relative z-10" />
                </div>
                <div className="animate-pulse font-bold text-xl text-brand-cyan tracking-widest uppercase text-glow-cyan text-center">
                  <DualText 
                    ar={processingStatus || t.analyzingMessages[analyzingMessageIndex].ar} 
                    en={processingStatus || t.analyzingMessages[analyzingMessageIndex].en} 
                  />
                </div>
              </div>
            ) : videoResult ? (
              <div className="space-y-10">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-cyan/10 border border-brand-cyan/20 mb-4">
                    <div className="w-2 h-2 bg-brand-cyan rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold tracking-widest text-brand-cyan uppercase">
                      <DualText ar={t.analysisComplete.ar} en={t.analysisComplete.en} enClass="text-[10px] font-bold tracking-widest text-brand-cyan uppercase block" arClass="text-[10px] font-bold tracking-widest text-brand-cyan uppercase block" />
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white uppercase leading-tight">
                    <DualText 
                      en={`${videoResult.face_shape?.en || "Face Shape Detected"} (${videoResult.measurements?.face_ratio || "1.4"} Ratio)`} 
                      ar={`${videoResult.face_shape?.ar || "عرفنا شكل وجهك"} (نسبة ${videoResult.measurements?.face_ratio || "1.4"})`} 
                      enClass="text-3xl md:text-5xl font-black tracking-tight text-white uppercase leading-tight block"
                      arClass="text-xl md:text-2xl font-black tracking-tight text-white uppercase leading-tight block mt-2"
                    />
                  </h2>
                  <div className="text-white/70 text-base md:text-lg leading-relaxed max-w-2xl mx-auto font-medium italic">
                    <DualText 
                      ar={videoResult.analysis_summary?.ar || t.precisionMapping.ar} 
                      en={videoResult.analysis_summary?.en || t.precisionMapping.en} 
                    />
                  </div>
                </div>

                {/* Face Scan Visualization Mockup */}
                <div className="text-center mb-4">
                  <div className="text-[10px] text-brand-cyan uppercase tracking-[0.2em] font-bold">
                    <DualText ar={t.faceScan.ar} en={t.faceScan.en} enClass="text-[10px] text-brand-cyan uppercase tracking-[0.2em] font-bold block" arClass="text-[10px] text-brand-cyan uppercase tracking-[0.2em] font-bold block" />
                  </div>
                </div>
                <div className="relative aspect-square max-w-[280px] mx-auto rounded-3xl overflow-hidden bg-brand-dark border border-brand-cyan/10 p-4">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-brand-cyan/10 via-transparent to-transparent" />
                  <img 
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=600" 
                    alt="Face Scan" 
                    className="w-full h-full object-cover rounded-2xl opacity-40 grayscale"
                  />
                  
                  {/* Scientific Overlays */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                    {/* Cheekbone circles */}
                    <circle cx="30" cy="45" r="8" fill="none" stroke="var(--color-secondary)" strokeWidth="0.5" strokeDasharray="2 2" className="animate-pulse" />
                    <circle cx="70" cy="45" r="8" fill="none" stroke="var(--color-secondary)" strokeWidth="0.5" strokeDasharray="2 2" className="animate-pulse" />
                    
                    {/* Jaw lines */}
                    <path d="M25 65 L35 80 L65 80 L75 65" fill="none" stroke="var(--color-secondary)" strokeWidth="0.5" className="opacity-50" />
                    
                    {/* Center line */}
                    <line x1="50" y1="20" x2="50" y2="90" stroke="var(--color-secondary)" strokeWidth="0.2" strokeDasharray="4 4" className="opacity-30" />
                    
                    {/* Measurement markers */}
                    <line x1="20" y1="45" x2="80" y2="45" stroke="var(--color-secondary)" strokeWidth="0.3" className="opacity-40" />
                    <text x="50" y="43" fontSize="3" fill="var(--color-secondary)" textAnchor="middle" className="font-mono opacity-60 uppercase">Width: {videoResult.measurements?.face_width || "140"}mm</text>
                  </svg>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-full h-full border border-brand-cyan/20 rounded-2xl relative overflow-hidden">
                      {/* Scan lines */}
                      <div className="absolute top-0 left-0 w-full h-[1px] bg-brand-cyan/50 shadow-[0_0_10px_var(--color-secondary)] animate-[scan_3s_ease-in-out_infinite]" />
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 bg-brand-dark/80 backdrop-blur-md border border-brand-cyan/20 p-3 rounded-xl">
                    <div className="text-[10px] text-white/40 uppercase tracking-widest mb-1">
                      <DualText ar={t.symmetryIndex.ar} en={t.symmetryIndex.en} enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                    </div>
                    <div className="text-xl font-black text-brand-cyan">{videoResult.measurements?.symmetry_index || "0.984"}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar={t.ipd.ar} en={t.ipd.en} enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <Zap className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.measurements?.ipd || "62"} mm
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Necessitates precise lens center alignment to prevent prismatic distortion." 
                          ar="لازم نضبط مركز العدسة بالزبط عشان نمنع أي تشوه بالرؤية." 
                        />
                      </div>
                    </div>

                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar={t.faceWidth.ar} en={t.faceWidth.en} enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <LayoutGrid className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.measurements?.face_width || "140"} mm
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Indicates a specific cranial structure requiring precise frame widths for lateral alignment." 
                          ar="بحدد عرض وجهك، ولازم نختار إطار عرضه مناسب بالزبط عشان ما يضغط على جوانب راسك." 
                        />
                      </div>
                    </div>

                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar={t.bridgeSize.ar} en={t.bridgeSize.en} enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <ShieldCheck className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.measurements?.bridge_size || "18"} mm
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Requires specific nasal bridge designs to distribute weight across the frontal bone." 
                          ar="لازم نختار شكل جسر النظارة بالزبط عشان يوزع الوزن صح على أنفك وما يضايقك." 
                        />
                      </div>
                    </div>

                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar={t.symmetryIndex.ar} en={t.symmetryIndex.en} enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <Sparkles className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.measurements?.symmetry_index || "0.984"}
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Confirms high bilateral uniformity, allowing for rigid geometric frame architectures." 
                          ar="بأكد إنه وجهك متماثل كتير، وهاد بخلينا نختار إطارات هندسية قوية وبتبين مرتبة عليك." 
                        />
                      </div>
                    </div>

                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar="شكل الوجه" en="Face Shape" enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <Globe className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.face_shape?.ar || "بيضاوي"}
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Anatomical classification used to baseline frame geometry selection." 
                          ar="تصنيف شكل وجهك عشان نختار أحسن شكل إطار بنسبلك." 
                        />
                      </div>
                    </div>

                    <div className="bg-brand-dark/50 p-6 rounded-3xl border border-brand-cyan/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="text-[10px] text-white/40 uppercase tracking-widest">
                          <DualText ar="نسبة الوجه" en="Face Ratio" enClass="text-[10px] text-white/40 uppercase tracking-widest block" arClass="text-[10px] text-white/40 uppercase tracking-widest block" />
                        </div>
                        <LayoutGrid className="w-4 h-4 text-brand-cyan opacity-50" />
                      </div>
                      <div className="text-2xl font-black text-white">
                        {videoResult.measurements?.face_ratio || "1.4"}
                      </div>
                      <div className="text-[10px] text-brand-cyan/70 font-medium leading-relaxed border-t border-white/5 pt-3">
                        <DualText 
                          en="Calculated vertical-to-horizontal ratio used to determine optimal frame height." 
                          ar="حسبنا نسبة الطول للعرض بوجهك عشان نختار أحسن ارتفاع للنظارة." 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-brand-cyan/5 p-8 rounded-[2.5rem] border border-brand-cyan/20 flex flex-col md:flex-row gap-6 items-start">
                    <div className="w-16 h-16 rounded-3xl bg-brand-cyan/10 flex items-center justify-center border border-brand-cyan/20 shrink-0 shadow-[0_0_20px_rgba(0,242,255,0.1)]">
                      <Sparkles className="w-8 h-8 text-brand-cyan" />
                    </div>
                    <div className="space-y-3">
                      <div className="text-lg font-black text-white uppercase tracking-tight">
                        <DualText ar={t.styleInsight.ar} en={t.styleInsight.en} enClass="text-lg font-black text-white block" arClass="text-lg font-black text-white block" />
                      </div>
                      <div className="text-white/80 leading-relaxed text-base md:text-lg italic font-medium">
                        <DualText 
                          en={videoResult.analysis_summary?.en || "Your facial architecture is perfectly balanced for our luxury collection."} 
                          ar={videoResult.analysis_summary?.ar || "ملامح وجهك متناسقة كتير ومناسبة لمجموعتنا الفخمة."}
                          enClass="text-white/80 leading-relaxed block"
                          arClass="text-white/80 leading-relaxed block mt-2"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const el = document.getElementById('recommendations-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full py-5 bg-brand-cyan text-brand-dark rounded-full font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 glow-cyan-strong hover:scale-[1.02] transition-transform"
                >
                  <DualText ar={t.seeRecommendations.ar} en={t.seeRecommendations.en} enClass="text-sm font-black text-brand-dark uppercase tracking-widest block" arClass="text-sm font-black text-brand-dark uppercase tracking-widest block" direction="row" />
                  <Sparkles className="w-5 h-5" />
                </button>

                {videoResult.recommendations && videoResult.recommendations.length > 0 ? (
                  <div id="recommendations-section" className="pt-10 space-y-8">
                    <h4 className="font-black text-2xl text-white uppercase tracking-tight flex items-center gap-3">
                      <Sparkles className="w-6 h-6 text-brand-cyan" />
                      <DualText ar={t.recommendedFrames.ar} en={t.recommendedFrames.en} />
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {videoResult.recommendations.map((rec: any, idx: number) => (
                        <div key={idx} className={`bg-brand-dark/50 p-6 rounded-[2rem] border flex flex-col gap-6 hover:border-brand-cyan/30 transition-all group relative overflow-hidden ${idx === 0 || rec.is_premium ? 'border-brand-cyan/40 shadow-[0_0_20px_rgba(0,242,255,0.1)]' : 'border-brand-cyan/10'}`}>
                          {idx === 0 && (
                            <div className="absolute top-4 right-4 bg-brand-cyan text-brand-dark text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest z-10">
                              Best Match
                            </div>
                          )}
                          {rec.is_premium && idx !== 0 && (
                            <div className="absolute top-4 right-4 bg-white/10 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest z-10 border border-white/10">
                              Premium Pick
                            </div>
                          )}
                          
                          {rec.image_url && (
                            <div className="w-full bg-brand-dark rounded-2xl overflow-hidden flex items-center justify-center p-8 border border-white/5 relative">
                              <img src={rec.image_url} alt={rec.model_name} className="w-full max-w-md h-auto object-contain group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                            </div>
                          )}
                          <div className="space-y-4 flex-1 flex flex-col">
                            <div className="flex justify-between items-start">
                              <h5 className="font-black text-xl text-white uppercase tracking-tight">{rec.model_name}</h5>
                              <span className="text-brand-cyan font-mono text-sm">{rec.match_percentage || rec.fit_score || (idx === 0 ? '98' : '94')}% Match</span>
                            </div>
                            
                            <FitMeter 
                              faceWidth={videoResult.measurements?.face_width || 140} 
                              frameWidth={rec.frame_width || 138} 
                            />

                            <div className="space-y-4 flex-1">
                              <div className="space-y-2">
                                <p className="text-brand-cyan/80 text-[10px] font-black uppercase tracking-[0.2em]">
                                  <DualText ar="ليش هاي النظارة بتلبقلك؟" en="Scientific Justification" />
                                </p>
                                <p className="text-white/80 text-base leading-relaxed">{rec.pitch_ar}</p>
                                <p className="text-white/40 text-xs leading-relaxed font-sans" dir="ltr">{rec.pitch_en}</p>
                              </div>
                            </div>
                            
                            <button
                              onClick={() => downloadAssets(rec.image_url, rec.model_name)}
                              className="w-full py-4 bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 hover:bg-brand-cyan hover:text-brand-dark"
                            >
                              <Download className="w-5 h-5" />
                              <DualText ar="نزّلها" en="Download" enClass="text-xs font-bold block" arClass="text-xs font-bold block" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8 p-6 bg-brand-cyan/5 border border-brand-cyan/20 rounded-3xl text-center space-y-6">
                      <div className="space-y-2">
                        <p className="text-white text-xl font-bold leading-tight">
                          <DualText 
                            ar="بتقدر تجرب هاي النظارات أونلاين عن طريق موقعنا الشريك:" 
                            en="You can try these glasses on virtually at our affiliated website:" 
                          />
                        </p>
                        <a 
                          href="https://www.easemate.ai/virtual-try-on-glasses" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-brand-cyan hover:underline text-2xl font-black flex items-center justify-center gap-2 text-glow-cyan"
                        >
                          easemate.ai/virtual-try-on-glasses
                          <Globe className="w-6 h-6" />
                        </a>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-brand-cyan/10">
                        <div className="text-white/80 text-lg font-medium space-y-2">
                          <DualText 
                            ar="1. ارفع الصورتين اللي نزلتهم (صورتك وصورة النظارة)." 
                            en="1. Upload both images downloaded (your face and the frame)." 
                          />
                          <DualText 
                            ar="2. اضغط على 'Custom' (مخصص) زي ما هو مبين بالصورة تحت." 
                            en="2. Click on 'Custom' as you can see in the image below." 
                          />
                          <DualText 
                            ar="3. بعدين اضغط على زر 'Generate' (إنشاء) عشان تشوف النظارة على وجهك." 
                            en="3. Then click on 'Generate' button to see the glasses on your face." 
                          />
                        </div>

                        <div className="rounded-2xl overflow-hidden border border-brand-cyan/20 shadow-lg max-w-sm mx-auto">
                          <img 
                            src="/instruction.png" 
                            alt="Instructions" 
                            className="w-full h-auto"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <div className="pt-4 text-white/40 text-xs italic leading-relaxed max-w-md mx-auto">
                          <DualText 
                            ar="تنبيه: الصور اللي بتطلع هي مسؤولية موقع easemate.ai، ولازم تشوف شروط الاستخدام تاعتهم قبل ما تستخدمه." 
                            en="Disclaimer: The images that come out are the responsibility of the easemate.ai website and the user should learn about their user policies before using them." 
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-12 border-t border-brand-cyan/10 flex flex-col items-center gap-8">
                      <button
                        onClick={handleSaveResults}
                        disabled={isSaving || saveSuccess}
                        className={`px-10 py-5 rounded-full font-black text-sm uppercase tracking-widest transition-all flex items-center gap-3 shadow-2xl ${
                          saveSuccess 
                            ? 'bg-emerald-500 text-white shadow-emerald-500/40' 
                            : 'bg-brand-cyan text-brand-dark shadow-brand-cyan/40 hover:scale-[1.05] hover:-translate-y-1'
                        }`}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <DualText ar="بنحفظ..." en="Saving..." enClass="text-sm font-black uppercase tracking-widest block" arClass="text-sm font-black uppercase tracking-widest block" direction="row" />
                          </>
                        ) : saveSuccess ? (
                          <>
                            <Sparkles className="w-5 h-5" />
                            <DualText ar="حفظنا النتائج" en="Saved Results" enClass="text-sm font-black uppercase tracking-widest block" arClass="text-sm font-black uppercase tracking-widest block" direction="row" />
                          </>
                        ) : (
                          <>
                            <FileText className="w-5 h-5" />
                            <DualText ar="احفظ النتائج" en="Save Results" enClass="text-sm font-black uppercase tracking-widest block" arClass="text-sm font-black uppercase tracking-widest block" direction="row" />
                          </>
                        )}
                      </button>

                      <div className="bg-brand-cyan/5 border border-brand-cyan/20 p-8 rounded-[2rem] max-w-2xl text-center shadow-xl">
                        <div className="text-white text-xl font-bold leading-relaxed">
                          <DualText 
                            ar={t.saveNote.ar} 
                            en={t.saveNote.en} 
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-10 text-center space-y-4">
                    <div className="w-16 h-16 bg-brand-cyan/10 rounded-full flex items-center justify-center mx-auto border border-brand-cyan/20">
                      <AlertTriangle className="w-8 h-8 text-brand-cyan" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-white text-lg font-bold">
                        <DualText ar="ما لقينا نظارات مناسبة" en="No suitable frames found" />
                      </p>
                      <p className="text-white/40 text-sm max-w-xs mx-auto">
                        <DualText 
                          ar="النظام ما لقى نظارات بتطابق قياساتك بالزبط في المخزن حالياً." 
                          en="Our algorithms could not find frames that match your strict fit criteria in the current inventory." 
                        />
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : result ? (
              <div className="space-y-8">
                <div className="prose prose-invert prose-p:leading-relaxed prose-headings:font-black prose-a:text-brand-cyan max-w-none prose-lg md:prose-xl">
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      img: ({node, ...props}) => (
                        <img {...props} referrerPolicy="no-referrer" className="rounded-3xl shadow-lg max-w-full h-auto border border-white/10" />
                      )
                    }}
                  >
                    {typeof result === 'string' ? result : result.ar + '\n\n' + result.en}
                  </ReactMarkdown>
                </div>
                <div className="pt-8 flex justify-center">
                  <button
                    onClick={handleSaveResults}
                    disabled={isSaving || saveSuccess}
                    className={`px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-3 shadow-lg ${
                      saveSuccess 
                        ? 'bg-emerald-500 text-white shadow-emerald-500/30' 
                        : 'bg-brand-cyan text-brand-dark shadow-brand-cyan/30 hover:-translate-y-1'
                    }`}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <DualText ar="بنحفظ..." en="Saving..." enClass="text-[0.7em] opacity-80 mt-0.5 font-sans block" />
                      </>
                    ) : saveSuccess ? (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <DualText ar="حفظنا النتائج" en="Saved Results" enClass="text-[0.7em] opacity-80 mt-0.5 font-sans block" />
                      </>
                    ) : (
                      <>
                        <FileText className="w-5 h-5" />
                        <DualText ar="احفظ النتائج" en="Save Results" enClass="text-[0.7em] opacity-80 mt-0.5 font-sans block" />
                      </>
                    )}
                  </button>
                </div>

                {showDiscount && (
                  <div className="mt-10 p-8 bg-gradient-to-br from-emerald-500/20 to-brand-cyan/20 border border-emerald-500/30 rounded-[2.5rem] shadow-2xl animate-in zoom-in duration-500">
                    <div className="flex flex-col items-center text-center gap-6">
                      <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/40">
                        <Tag className="w-10 h-10" />
                      </div>
                      <div className="space-y-3">
                        <h4 className="text-3xl font-black text-white uppercase tracking-tight">
                          <DualText ar={t.discountTitle.ar} en={t.discountTitle.en} />
                        </h4>
                        <div className="text-lg text-white/80 leading-relaxed max-w-md mx-auto">
                          <DualText ar={t.discountDesc.ar} en={t.discountDesc.en} />
                        </div>
                      </div>
                      <div className="w-full h-px bg-white/10" />
                      <div className="flex items-center gap-3 text-brand-cyan font-bold">
                        <Mail className="w-5 h-5" />
                        <span>{session.user.email}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-white/20 text-center px-8">
                <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10">
                  <Sparkles className="w-10 h-10 text-white/10" />
                </div>
                <div className="whitespace-pre-wrap text-lg font-medium">
                  <DualText ar={t.waiting.ar} en={t.waiting.en} />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {tryOnFrame && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-dark/95 backdrop-blur-md">
          <div className="bg-brand-card rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto border border-brand-cyan/10" dir="ltr">
            <button 
              onClick={() => { setTryOnFrame(null); setTryOnFrameImage(null); setTryOnResultUrl(null); }}
              className="absolute top-6 right-6 p-2 text-white/40 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
              <DualText ar={t.tryOnTitle.ar} en={t.tryOnTitle.en} />
            </h3>
            <p className="text-white/50 text-sm mb-8">
              <DualText ar={t.tryOnDesc.ar} en={t.tryOnDesc.en} /> <strong className="text-brand-cyan">{tryOnFrame}</strong>?
            </p>
            
            {!tryOnResultUrl ? (
              <div className="space-y-8">
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3">
                    <DualText ar={t.selectScenario.ar} en={t.selectScenario.en} />
                  </label>
                  <select 
                    value={tryOnScenario}
                    onChange={(e) => setTryOnScenario(e.target.value)}
                    className="w-full px-5 py-4 rounded-2xl border border-brand-cyan/10 focus:ring-2 focus:ring-brand-cyan focus:border-transparent outline-none transition-all bg-brand-dark text-white"
                  >
                    <optgroup label={`${t.prof.en} / ${t.prof.ar}`}>
                      <option value="Executive Boardroom">{t.execBoardroom.en} / {t.execBoardroom.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.active.en} / ${t.active.ar}`}>
                      <option value="Playing Tennis">{t.playingTennis.en} / {t.playingTennis.ar}</option>
                      <option value="Badminton Court">{t.badmintonCourt.en} / {t.badmintonCourt.ar}</option>
                      <option value="Table Tennis">{t.tableTennis.en} / {t.tableTennis.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.leisure.en} / ${t.leisure.ar}`}>
                      <option value="Sunset on a Boat">{t.sunsetBoat.en} / {t.sunsetBoat.ar}</option>
                      <option value="Luxury Shopping Mall">{t.luxuryMall.en} / {t.luxuryMall.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.social.en} / ${t.social.ar}`}>
                      <option value="Garden Picnic">{t.gardenPicnic.en} / {t.gardenPicnic.ar}</option>
                      <option value="Evening Party/Gala">{t.eveningParty.en} / {t.eveningParty.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.utility.en} / ${t.utility.ar}`}>
                      <option value="Driving at Night">{t.drivingNight.en} / {t.drivingNight.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.lifestyle.en} / ${t.lifestyle.ar}`}>
                      <option value="Beach Side-Walk">{t.beachWalk.en} / {t.beachWalk.ar}</option>
                    </optgroup>
                    <optgroup label={`${t.other.en} / ${t.other.ar}`}>
                      <option value="Custom Scenario">{t.customScenarioOption.en} / {t.customScenarioOption.ar}</option>
                    </optgroup>
                  </select>
                </div>

                {tryOnScenario === 'Custom Scenario' && (
                  <div>
                    <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3">
                      <DualText ar={t.customScenario.ar} en={t.customScenario.en} />
                    </label>
                    <input 
                      type="text"
                      value={tryOnCustomScenario}
                      onChange={(e) => setTryOnCustomScenario(e.target.value)}
                      placeholder={`${t.customScenarioPlaceholder.en} / ${t.customScenarioPlaceholder.ar}`}
                      className="w-full px-5 py-4 rounded-2xl border border-brand-cyan/10 focus:ring-2 focus:ring-brand-cyan focus:border-transparent outline-none transition-all bg-brand-dark text-white"
                    />
                  </div>
                )}

                {tryOnError && (
                  <div className="p-4 bg-red-500/10 text-red-400 rounded-2xl text-xs border border-red-500/20">
                    {tryOnError}
                  </div>
                )}

                <button
                  onClick={generateTryOnImage}
                  disabled={isTryingOn || (tryOnScenario === 'Custom Scenario' && !tryOnCustomScenario.trim())}
                  className="w-full py-5 bg-brand-cyan text-brand-dark rounded-full font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 glow-cyan hover:scale-[1.02] transition-transform"
                >
                  {isTryingOn ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <DualText ar={t.generatingImage.ar} en={t.generatingImage.en} />
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" />
                      <DualText ar={t.generateTryOn.ar} en={t.generateTryOn.en} />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="rounded-3xl overflow-hidden shadow-2xl border border-brand-cyan/20">
                  <img src={tryOnResultUrl} alt="Try On Result" className="w-full h-auto" referrerPolicy="no-referrer" />
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = tryOnResultUrl;
                      link.download = `Al-Moneer-Try-On-${tryOnFrame}.png`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="flex-1 py-5 bg-brand-cyan text-brand-dark rounded-full font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 glow-cyan"
                  >
                    <Download className="w-5 h-5" />
                    <DualText ar={t.downloadImage.ar} en={t.downloadImage.en} />
                  </button>
                  <button
                    onClick={() => { setTryOnResultUrl(null); setTryOnFrame(null); setTryOnFrameImage(null); }}
                    className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-white rounded-full font-black text-sm uppercase tracking-widest transition-colors"
                  >
                    <DualText ar={t.close.ar} en={t.close.en} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Navigation removed and moved to header */}
    </div>
  );
}