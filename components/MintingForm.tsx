'use client';

import React, { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { 
    TOKEN_PROGRAM_ID,
    createAssociatedTokenAccountInstruction,
    getAssociatedTokenAddress,
    createMintToInstruction,
    getMinimumBalanceForRentExemptMint
} from '@solana/spl-token';
import { 
    PublicKey, 
    Transaction, 
} from '@solana/web3.js';
import {
    createV1,
    mplTokenMetadata,
    TokenStandard,
} from '@metaplex-foundation/mpl-token-metadata';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { 
    generateSigner, 
    percentAmount, 
    createGenericFile,
} from '@metaplex-foundation/umi';
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

const MintingForm = () => {
    const { connection } = useConnection();
    const { publicKey, wallet } = useWallet();
    
    const [tokenName, setTokenName] = useState('');
    const [tokenSymbol, setTokenSymbol] = useState('');
    const [tokenUri, setTokenUri] = useState('');
    const [decimals, setDecimals] = useState(9);
    const [mintAmount, setMintAmount] = useState('');
    const [mintAddress, setMintAddress] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const createNewMint = async () => {
        if (!publicKey || !wallet) {
            alert('Please connect your wallet first');
            return;
        }

        if (!tokenName || !tokenSymbol) {
            alert('Please provide token name and symbol');
            return;
        }

        setIsLoading(true);
        try {
            const umi = createUmi(connection.rpcEndpoint)
                .use(mplTokenMetadata())
                .use(walletAdapterIdentity(wallet.adapter));

            const mint = generateSigner(umi);

            await createV1(umi, {
                mint,
                authority: umi.identity,
                name: tokenName,
                symbol: tokenSymbol,
                uri: tokenUri || '',
                sellerFeeBasisPoints: percentAmount(0),
                decimals: decimals,
                tokenStandard: TokenStandard.Fungible,
            }).sendAndConfirm(umi);

            setMintAddress(mint.publicKey.toString());
            
            alert(`Token mint created successfully with metadata!\nMint Address: ${mint.publicKey.toString()}`);
            
            return new PublicKey(mint.publicKey.toString());
        } catch (error) {
            console.error('Error creating mint:', error);
            alert('Failed to create token mint: ' + (error as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    const createAssociatedTokenAccount = async () => {
        if (!publicKey || !mintAddress || !wallet) {
            alert('Please connect wallet and create mint first');
            return;
        }

        setIsLoading(true);
        try {
            const mintPublicKey = new PublicKey(mintAddress);
            
            const associatedTokenAddress = await getAssociatedTokenAddress(
                mintPublicKey,
                publicKey
            );

            const accountInfo = await connection.getAccountInfo(associatedTokenAddress);
            
            if (accountInfo) {
                alert('Associated token account already exists!');
                return associatedTokenAddress;
            }

            const transaction = new Transaction().add(
                createAssociatedTokenAccountInstruction(
                    publicKey,
                    associatedTokenAddress,
                    publicKey,
                    mintPublicKey
                )
            );

            const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = publicKey;

            const signature = await wallet.adapter.sendTransaction(transaction, connection);
            
            await connection.confirmTransaction({
                signature,
                blockhash,
                lastValidBlockHeight
            });

            alert(`Associated token account created!\nAddress: ${associatedTokenAddress.toBase58()}\nSignature: ${signature}`);
            
            return associatedTokenAddress;
        } catch (error) {
            console.error('Error creating associated token account:', error);
            alert('Failed to create associated token account: ' + (error as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    const mintTokens = async () => {
        if (!publicKey || !mintAddress || !mintAmount || !wallet) {
            alert('Please provide all required fields');
            return;
        }

        setIsLoading(true);
        try {
            const mintPublicKey = new PublicKey(mintAddress);
            
            const associatedTokenAddress = await getAssociatedTokenAddress(
                mintPublicKey,
                publicKey
            );

            const accountInfo = await connection.getAccountInfo(associatedTokenAddress);
            
            const transaction = new Transaction();

            if (!accountInfo) {
                transaction.add(
                    createAssociatedTokenAccountInstruction(
                        publicKey,
                        associatedTokenAddress,
                        publicKey,
                        mintPublicKey
                    )
                );
            }

            const amount = parseFloat(mintAmount) * Math.pow(10, decimals);
            transaction.add(
                createMintToInstruction(
                    mintPublicKey,
                    associatedTokenAddress,
                    publicKey,
                    amount
                )
            );

            const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = publicKey;

            const signature = await wallet.adapter.sendTransaction(transaction, connection);
            
            await connection.confirmTransaction({
                signature,
                blockhash,
                lastValidBlockHeight
            });
            alert(`Successfully minted ${mintAmount} tokens!\nSignature: ${signature}`);
            
            setMintAmount('');
        } catch (error) {
            console.error('Error minting tokens:', error);
            alert('Failed to mint tokens: ' + (error as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    const getTokenBalance = async () => {
        if (!publicKey || !mintAddress) {
            alert('Please connect wallet and create mint first');
            return;
        }

        try {
            const mintPublicKey = new PublicKey(mintAddress);
            const associatedTokenAddress = await getAssociatedTokenAddress(
                mintPublicKey,
                publicKey
            );

            const balance = await connection.getTokenAccountBalance(associatedTokenAddress);
            
            alert(`Token Balance: ${balance.value.uiAmount} ${tokenSymbol || 'tokens'}`);
            
            return balance.value.uiAmount;
        } catch (error) {
            console.error('Error getting token balance:', error);
            alert('Failed to get token balance. Account may not exist yet.');
            return null;
        }
    };

    return (
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle>Token Minting</CardTitle>
                <CardDescription>
                    Create and mint your own SPL tokens with metadata
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="tokenName">Token Name *</Label>
                    <Input
                        id="tokenName"
                        placeholder="My Awesome Token"
                        value={tokenName}
                        onChange={(e) => setTokenName(e.target.value)}
                        maxLength={32}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="tokenSymbol">Token Symbol *</Label>
                    <Input
                        id="tokenSymbol"
                        placeholder="MAT"
                        value={tokenSymbol}
                        onChange={(e) => setTokenSymbol(e.target.value.toUpperCase())}
                        maxLength={10}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="tokenUri">Token URI (Optional)</Label>
                    <Input
                        id="tokenUri"
                        placeholder="https://arweave.net/..."
                        value={tokenUri}
                        onChange={(e) => setTokenUri(e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                        Link to JSON metadata (image, description, etc.)
                    </p>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="decimals">Decimals</Label>
                    <Input
                        id="decimals"
                        type="number"
                        value={decimals}
                        onChange={(e) => setDecimals(parseInt(e.target.value))}
                        min="0"
                        max="9"
                    />
                </div>

                <Button 
                    onClick={createNewMint} 
                    disabled={!publicKey || isLoading || !tokenName || !tokenSymbol}
                    className="w-full"
                >
                    {isLoading ? 'Creating...' : 'Create Token with Metadata'}
                </Button>

                {mintAddress && (
                    <>
                        <div className="space-y-2">
                            <Label>Mint Address</Label>
                            <Input value={mintAddress} readOnly className="text-xs" />
                        </div>

                        <Button 
                            onClick={createAssociatedTokenAccount} 
                            disabled={!publicKey || isLoading}
                            className="w-full"
                            variant="secondary"
                        >
                            {isLoading ? 'Creating...' : 'Create Associated Token Account'}
                        </Button>

                        <div className="space-y-2">
                            <Label htmlFor="mintAmount">Amount to Mint</Label>
                            <Input
                                id="mintAmount"
                                type="number"
                                placeholder="1000"
                                value={mintAmount}
                                onChange={(e) => setMintAmount(e.target.value)}
                            />
                        </div>

                        <Button 
                            onClick={mintTokens} 
                            disabled={!publicKey || isLoading || !mintAmount}
                            className="w-full"
                        >
                            {isLoading ? 'Minting...' : 'Mint Tokens'}
                        </Button>

                        <Button 
                            onClick={getTokenBalance} 
                            disabled={!publicKey || isLoading}
                            className="w-full"
                            variant="outline"
                        >
                            Check Balance
                        </Button>
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default MintingForm;