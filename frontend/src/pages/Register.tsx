import { useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { ChessPiece } from '../components/ChessPiece';

export function Register() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex items-center justify-center px-5 py-24">
      <AnimatedBackground />
      <div className="relative w-full">
        <div className="hidden lg:block absolute left-10 top-1/4 animate-float-slow opacity-30 pointer-events-none">
          <ChessPiece type="n" color="w" size="xl" />
        </div>
        <div
          className="hidden lg:block absolute right-12 bottom-1/4 animate-float-medium opacity-30 pointer-events-none"
          style={{ animationDelay: '1.5s' }}
        >
          <ChessPiece type="q" color="b" size="xl" />
        </div>

        <AuthForm mode="register" onToggle={() => void navigate('/login')} onSuccess={() => void navigate('/')} />
      </div>
    </div>
  );
}
