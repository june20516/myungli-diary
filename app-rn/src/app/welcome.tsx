import { WelcomeScreen } from '@/features/onboarding/presentation/welcome-screen';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function WelcomeRoute() {
  const openScreen = useOpenScreen();
  return (
    <WelcomeScreen
      onStart={() => {
        openScreen('onboard-call');
      }}
      onSignIn={() => {
        openScreen('login');
      }}
    />
  );
}
