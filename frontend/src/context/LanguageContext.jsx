
import {
  createContext,
  useContext,
  useMemo,
  useState,
} from "react";

const LanguageContext = createContext(null);

const translations = {
  en: {
    overview: "Overview",
    analyzeTweet: "Analyze Tweet",
    analyzeLongPost: "Analyze Long Post",
    analyzeComments: "Analyze Multiple Comments",
    history: "My History",
    settings: "Settings",
    notifications: "Notifications",
    askAI: "Ask TweetSense AI",
    openAI: "Open AI Assistant",
    search: "Search brands, topics or keywords...",
    profile: "My Profile & Account Information",
    fullName: "Full Name",
    save: "Save Changes",
    language: "Language Preferences",
    currentLanguage: "Current Language",
    notificationPreferences: "Notification Preferences",
    brandMentions: "New brand mentions & comments",
    negativeSpike: "Negative sentiment spike alerts",
    trending: "Trending topic detection",
    reputation: "Reputation risk warnings",
    aiInsights: "Important AI insights",
    threshold: "Negative Spike Threshold (%)",
    theme: "Theme Preferences",
    light: "Light Slate Mode",
    dark: "Dark Navy Mode",
    currentTheme: "Current theme",
    password: "Password & Security",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    updatePassword: "Update Password",
    logout: "Logout",
    personalAccount: "Personal Account",
    welcome: "Welcome back",
    analyzeContent: "Analyze Content",
    saveLanguage: "Save / Apply Language",
  },

  te: {
    overview: "అవలోకనం",
    analyzeTweet: "ట్వీట్ విశ్లేషణ",
    analyzeLongPost: "పొడవైన పోస్ట్ విశ్లేషణ",
    analyzeComments: "అనేక వ్యాఖ్యల విశ్లేషణ",
    history: "నా చరిత్ర",
    settings: "సెట్టింగ్‌లు",
    notifications: "నోటిఫికేషన్‌లు",
    askAI: "TweetSense AIని అడగండి",
    openAI: "AI అసిస్టెంట్ తెరవండి",
    search: "బ్రాండ్‌లు, అంశాలు లేదా కీవర్డ్‌లను వెతకండి...",
    profile: "నా ప్రొఫైల్ మరియు ఖాతా సమాచారం",
    fullName: "పూర్తి పేరు",
    save: "మార్పులను సేవ్ చేయండి",
    language: "భాషా ప్రాధాన్యతలు",
    currentLanguage: "ప్రస్తుత భాష",
    notificationPreferences: "నోటిఫికేషన్ ప్రాధాన్యతలు",
    brandMentions: "కొత్త బ్రాండ్ ప్రస్తావనలు మరియు వ్యాఖ్యలు",
    negativeSpike: "ప్రతికూల సెంటిమెంట్ హెచ్చరికలు",
    trending: "ట్రెండింగ్ అంశాల గుర్తింపు",
    reputation: "ప్రతిష్ట ప్రమాద హెచ్చరికలు",
    aiInsights: "ముఖ్యమైన AI అంతర్దృష్టులు",
    threshold: "ప్రతికూల పెరుగుదల పరిమితి (%)",
    theme: "థీమ్ ప్రాధాన్యతలు",
    light: "లైట్ స్లేట్ మోడ్",
    dark: "డార్క్ నేవీ మోడ్",
    currentTheme: "ప్రస్తుత థీమ్",
    password: "పాస్‌వర్డ్ మరియు భద్రత",
    currentPassword: "ప్రస్తుత పాస్‌వర్డ్",
    newPassword: "కొత్త పాస్‌వర్డ్",
    confirmPassword: "కొత్త పాస్‌వర్డ్‌ను నిర్ధారించండి",
    updatePassword: "పాస్‌వర్డ్ నవీకరించండి",
    logout: "లాగ్ అవుట్",
    personalAccount: "వ్యక్తిగత ఖాతా",
    welcome: "తిరిగి స్వాగతం",
    analyzeContent: "కంటెంట్ విశ్లేషణ",
    saveLanguage: "భాషను సేవ్ చేయండి / వర్తింపజేయండి",
  },

  hi: {
    overview: "अवलोकन",
    analyzeTweet: "ट्वीट का विश्लेषण",
    analyzeLongPost: "लंबी पोस्ट का विश्लेषण",
    analyzeComments: "कई टिप्पणियों का विश्लेषण",
    history: "मेरा इतिहास",
    settings: "सेटिंग्स",
    notifications: "सूचनाएं",
    askAI: "TweetSense AI से पूछें",
    openAI: "AI सहायक खोलें",
    search: "ब्रांड, विषय या कीवर्ड खोजें...",
    profile: "मेरी प्रोफ़ाइल और खाता जानकारी",
    fullName: "पूरा नाम",
    save: "बदलाव सहेजें",
    language: "भाषा प्राथमिकताएं",
    currentLanguage: "वर्तमान भाषा",
    notificationPreferences: "सूचना प्राथमिकताएं",
    brandMentions: "नए ब्रांड उल्लेख और टिप्पणियां",
    negativeSpike: "नकारात्मक भावना अलर्ट",
    trending: "ट्रेंडिंग विषय पहचान",
    reputation: "प्रतिष्ठा जोखिम चेतावनी",
    aiInsights: "महत्वपूर्ण AI जानकारी",
    threshold: "नकारात्मक वृद्धि सीमा (%)",
    theme: "थीम प्राथमिकताएं",
    light: "लाइट स्लेट मोड",
    dark: "डार्क नेवी मोड",
    currentTheme: "वर्तमान थीम",
    password: "पासवर्ड और सुरक्षा",
    currentPassword: "वर्तमान पासवर्ड",
    newPassword: "नया पासवर्ड",
    confirmPassword: "नए पासवर्ड की पुष्टि करें",
    updatePassword: "पासवर्ड अपडेट करें",
    logout: "लॉग आउट",
    personalAccount: "व्यक्तिगत खाता",
    welcome: "वापसी पर स्वागत है",
    analyzeContent: "सामग्री का विश्लेषण",
    saveLanguage: "भाषा सहेजें / लागू करें",
  },

  kn: {
    overview: "ಅವಲೋಕನ",
    analyzeTweet: "ಟ್ವೀಟ್ ವಿಶ್ಲೇಷಣೆ",
    analyzeLongPost: "ದೀರ್ಘ ಪೋಸ್ಟ್ ವಿಶ್ಲೇಷಣೆ",
    analyzeComments: "ಬಹು ಕಾಮೆಂಟ್‌ಗಳ ವಿಶ್ಲೇಷಣೆ",
    history: "ನನ್ನ ಇತಿಹಾಸ",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    notifications: "ಅಧಿಸೂಚನೆಗಳು",
    askAI: "TweetSense AI ಕೇಳಿ",
    openAI: "AI ಸಹಾಯಕ ತೆರೆಯಿರಿ",
    search: "ಬ್ರ್ಯಾಂಡ್‌ಗಳು, ವಿಷಯಗಳು ಅಥವಾ ಕೀವರ್ಡ್‌ಗಳನ್ನು ಹುಡುಕಿ...",
    profile: "ನನ್ನ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಖಾತೆ ಮಾಹಿತಿ",
    fullName: "ಪೂರ್ಣ ಹೆಸರು",
    save: "ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ",
    language: "ಭಾಷಾ ಆದ್ಯತೆಗಳು",
    currentLanguage: "ಪ್ರಸ್ತುತ ಭಾಷೆ",
    notificationPreferences: "ಅಧಿಸೂಚನೆ ಆದ್ಯತೆಗಳು",
    brandMentions: "ಹೊಸ ಬ್ರ್ಯಾಂಡ್ ಉಲ್ಲೇಖಗಳು ಮತ್ತು ಕಾಮೆಂಟ್‌ಗಳು",
    negativeSpike: "ನಕಾರಾತ್ಮಕ ಭಾವನೆ ಎಚ್ಚರಿಕೆಗಳು",
    trending: "ಟ್ರೆಂಡಿಂಗ್ ವಿಷಯ ಪತ್ತೆ",
    reputation: "ಖ್ಯಾತಿ ಅಪಾಯ ಎಚ್ಚರಿಕೆಗಳು",
    aiInsights: "ಪ್ರಮುಖ AI ಒಳನೋಟಗಳು",
    threshold: "ನಕಾರಾತ್ಮಕ ಏರಿಕೆ ಮಿತಿ (%)",
    theme: "ಥೀಮ್ ಆದ್ಯತೆಗಳು",
    light: "ಲೈಟ್ ಸ್ಲೇಟ್ ಮೋಡ್",
    dark: "ಡಾರ್ಕ್ ನೇವಿ ಮೋಡ್",
    currentTheme: "ಪ್ರಸ್ತುತ ಥೀಮ್",
    password: "ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಭದ್ರತೆ",
    currentPassword: "ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್",
    newPassword: "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್",
    confirmPassword: "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ",
    updatePassword: "ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಿ",
    logout: "ಲಾಗ್ ಔಟ್",
    personalAccount: "ವೈಯಕ್ತಿಕ ಖಾತೆ",
    welcome: "ಮರಳಿ ಸ್ವಾಗತ",
    analyzeContent: "ವಿಷಯ ವಿಶ್ಲೇಷಣೆ",
    saveLanguage: "ಭಾಷೆಯನ್ನು ಉಳಿಸಿ / ಅನ್ವಯಿಸಿ",
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("tweetsense_language") || "en";
  });

  const changeLanguage = (value) => {
    setLanguage(value);
    localStorage.setItem("tweetsense_language", value);
  };

  const t = (key) => {
    return translations[language]?.[key] ||
      translations.en[key] ||
      key;
  };

  const value = useMemo(
    () => ({ language, changeLanguage, t }),
    [language]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
}
