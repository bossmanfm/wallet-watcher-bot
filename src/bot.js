const TelegramBot = require('node-telegram-bot-api');
const { ethers } = require('ethers');

const BOT_TOKEN = process.env.BOT_TOKEN;
const ETH_RPC_URL = process.env.ETH_RPC_URL || 'https://eth.llamarpc.com';

if (!BOT_TOKEN) {
  console.error('Error: BOT_TOKEN not set!');
  process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const provider = new ethers.JsonRpcProvider(ETH_RPC_URL);

// Store watched wallets: Map<address, {chatId, lastBalance, lastChecked}>
const watchedWallets = new Map();

// Validate Ethereum address
function isValidAddress(address) {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
}

// Format address for display
function formatAddress(address) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Check wallets every 1 minute
setInterval(async () => {
  for (const [address, data] of watchedWallets) {
    try {
      const currentBalance = await provider.getBalance(address);
      const currentBalanceEth = parseFloat(ethers.formatEther(currentBalance));
      
      if (data.lastBalance !== null) {
        const lastBalanceEth = parseFloat(ethers.formatEther(data.lastBalance));
        const diff = currentBalanceEth - lastBalanceEth;
        
        if (Math.abs(diff) > 0.0001) { // Threshold 0.0001 ETH
          const direction = diff > 0 ? '⬇️ IN' : '⬆️ OUT';
          bot.sendMessage(
            data.chatId,
            `${direction} *Transaction Detected*\n\n` +
            `Wallet: \`${formatAddress(address)}\`\n` +
            `Amount: ${Math.abs(diff).toFixed(6)} ETH\n` +
            `Balance: ${currentBalanceEth.toFixed(6)} ETH`,
            { parse_mode: 'Markdown' }
          );
        }
      }
      
      data.lastBalance = currentBalance;
      data.lastChecked = new Date();
    } catch (error) {
      console.error(`Error checking ${address}:`, error.message);
    }
  }
}, 60000);

// /start command
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(
    chatId,
    `👋 *Wallet Watcher Bot*\n\n` +
    `Monitor wallet address dan dapat notifikasi kalau ada transaksi.\n\n` +
    `Commands:\n` +
    `/watch <address> - Monitor wallet\n` +
    `/unwatch <address> - Stop monitoring\n` +
    `/list - Lihat watched wallets\n` +
    `/balance <address> - Cek ETH balance`,
    { parse_mode: 'Markdown' }
  );
});

// /watch command
bot.onText(/\/watch (0x[a-fA-F0-9]{40})/, async (msg, match) => {
  const chatId = msg.chat.id;
  const address = match[1].toLowerCase();

  if (!isValidAddress(address)) {
    bot.sendMessage(chatId, '❌ Invalid Ethereum address');
    return;
  }

  try {
    const balance = await provider.getBalance(address);
    
    watchedWallets.set(address, {
      chatId,
      lastBalance: balance,
      lastChecked: new Date()
    });

    bot.sendMessage(
      chatId,
      `✅ *Now Watching*\n\n` +
      `Address: \`${address}\`\n` +
      `Balance: ${parseFloat(ethers.formatEther(balance)).toFixed(6)} ETH\n\n` +
      `You'll be notified of new transactions.`,
      { parse_mode: 'Markdown' }
    );
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error checking wallet. Try again later.');
  }
});

// /unwatch command
bot.onText(/\/unwatch (0x[a-fA-F0-9]{40})/, (msg, match) => {
  const chatId = msg.chat.id;
  const address = match[1].toLowerCase();

  const data = watchedWallets.get(address);
  if (!data || data.chatId !== chatId) {
    bot.sendMessage(chatId, '❌ Wallet not found in your watch list');
    return;
  }

  watchedWallets.delete(address);
  bot.sendMessage(chatId, `✅ Stopped watching \`${formatAddress(address)}\``, { parse_mode: 'Markdown' });
});

// /list command
bot.onText(/\/list/, (msg) => {
  const chatId = msg.chat.id;
  const userWallets = Array.from(watchedWallets.entries())
    .filter(([_, data]) => data.chatId === chatId);

  if (userWallets.length === 0) {
    bot.sendMessage(chatId, '📭 No wallets being watched');
    return;
  }

  let message = '👀 *Your Watched Wallets*\n\n';
  userWallets.forEach(([address, data]) => {
    const balance = data.lastBalance ? parseFloat(ethers.formatEther(data.lastBalance)).toFixed(4) : '...';
    message += `• \`${formatAddress(address)}\` (${balance} ETH)\n`;
  });

  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
});

// /balance command
bot.onText(/\/balance (0x[a-fA-F0-9]{40})/, async (msg, match) => {
  const chatId = msg.chat.id;
  const address = match[1];

  try {
    const balance = await provider.getBalance(address);
    const ethBalance = parseFloat(ethers.formatEther(balance));
    
    bot.sendMessage(
      chatId,
      `💰 *Balance*\n\n` +
      `Address: \`${address}\`\n` +
      `ETH: ${ethBalance.toFixed(6)}`,
      { parse_mode: 'Markdown' }
    );
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error fetching balance');
  }
});

console.log('👀 Wallet Watcher Bot started!');
console.log('Commands: /start, /watch <address>, /unwatch <address>, /list, /balance <address>');
