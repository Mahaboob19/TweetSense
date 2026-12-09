import {Toaster} from 'react-hot-toast';
import LandingPage from './features/landing/LandingPage';

function App(){
  return (
    <>
      {/* Global bPlaceholder container that renders pop-up notification (toasts) on your screen when ever your app triggers them*/}
      <Toaster 
        position="top-right"
        toastOptions={{duration: 3000, style: {borderRadius: '12px', background: '#172554', color: '#ffffff'},}}
      />
      <LandingPage />
    </>
  );
}

export default App;