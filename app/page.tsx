import MintingForm from '../components/MintingForm';
import WalletConnect from '../components/WalletConnect';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <h1 className="text-4xl font-bold mb-8">Solana Minting Platform</h1>
      <WalletConnect />
      <MintingForm />
    </div>
  );
}