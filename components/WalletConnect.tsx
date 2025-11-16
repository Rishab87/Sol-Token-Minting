'use client';

import React from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

const WalletConnect = () => {
    const { publicKey, connected, disconnect } = useWallet();

    return (
        <Card className="w-full max-w-md mb-6">
            <CardHeader>
                <CardTitle>Wallet Connection</CardTitle>
                <CardDescription>
                    Connect your Solana wallet to start minting tokens
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <WalletMultiButton className="!bg-purple-600 hover:!bg-purple-700" />
                
                {connected && publicKey && (
                    <div className="text-sm text-gray-600">
                        <p className="font-semibold">Connected:</p>
                        <p className="truncate">{publicKey.toBase58()}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default WalletConnect;