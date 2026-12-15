"use client";

import {
	Activity,
	ArrowDownRight,
	ArrowUpRight,
	Bell,
	ChevronDown,
	CircleHelp,
	Clock3,
	Globe2,
	LayoutDashboard,
	LineChart,
	Search,
	Settings2,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type MarketPair = {
	symbol: string;
	name: string;
	category: "Forex" | "Crypto";
	bridgeSymbol: string;
	base: string;
	quote: string;
	bid: number;
	ask: number;
	change: number;
	changePct: number;
	decimals: number;
};

const markets: MarketPair[] = [
	{ symbol: "EUR/USD", name: "Euro / US Dollar", category: "Forex", bridgeSymbol: "EURUSD", base: "EU", quote: "US", bid: 1.08426, ask: 1.08438, change: 0.00142, changePct: 0.13, decimals: 5 },
	{ symbol: "GBP/USD", name: "British Pound / US Dollar", category: "Forex", bridgeSymbol: "GBPUSD", base: "GB", quote: "US", bid: 1.27184, ask: 1.27201, change: -0.00218, changePct: -0.17, decimals: 5 },
	{ symbol: "USD/JPY", name: "US Dollar / Japanese Yen", category: "Forex", bridgeSymbol: "USDJPY", base: "US", quote: "JP", bid: 149.385, ask: 149.401, change: 0.236, changePct: 0.16, decimals: 3 },
	{ symbol: "AUD/USD", name: "Australian Dollar / US Dollar", category: "Forex", bridgeSymbol: "AUDUSD", base: "AU", quote: "US", bid: 0.65417, ask: 0.65431, change: 0.00086, changePct: 0.13, decimals: 5 },
	{ symbol: "USD/CHF", name: "US Dollar / Swiss Franc", category: "Forex", bridgeSymbol: "USDCHF", base: "US", quote: "CH", bid: 0.89734, ask: 0.89749, change: -0.00113, changePct: -0.13, decimals: 5 },
	{ symbol: "BTC/USD", name: "Bitcoin / US Dollar", category: "Crypto", bridgeSymbol: "BTCUSD", base: "BTC", quote: "US", bid: 68420.1, ask: 68445.6, change: 914.2, changePct: 1.35, decimals: 2 },
	{ symbol: "ETH/USD", name: "Ethereum / US Dollar", category: "Crypto", bridgeSymbol: "ETHUSD", base: "ETH", quote: "US", bid: 3542.12, ask: 3544.08, change: -28.42, changePct: -0.79, decimals: 2 },
	{ symbol: "SOL/USD", name: "Solana / US Dollar", category: "Crypto", bridgeSymbol: "SOLUSD", base: "SOL", quote: "US", bid: 168.34, ask: 168.52, change: 4.12, changePct: 2.51, decimals: 2 },
];

type Position = {
	symbol: string;
	category: "Forex" | "Crypto";
	bridgeSymbol: string;
	ticket?: string;
	side: "Buy" | "Sell";
	size: number;
	entry: number;
	pnl: number;
};

const startingPositions: Position[] = [
	{ symbol: "GBP/USD", category: "Forex", bridgeSymbol: "GBPUSD", side: "Buy", size: 0.8, entry: 1.26982, pnl: 40.4 },
	{ symbol: "USD/JPY", category: "Forex", bridgeSymbol: "USDJPY", side: "Sell", size: 0.2, entry: 149.612, pnl: 15.1 },
];

const intervals = ["15m", "1H", "4H", "1D"] as const;
const accountBalance = 24680.5;
const marginPerLot = 1240;
const paperStorageKey = "pipwise-paper-positions";

type BridgePosition = {
	ticket: string;
	symbol: string;
	side: "Buy" | "Sell";
	volume: number;
	entryPrice: number;
	profit: number;
};

function formatPrice(value: number, decimals: number) {
	return value.toFixed(decimals);
}

function CurrencyMark({ code }: { code: string }) {
	return (
		<span className={`currency-mark currency-mark-${code.toLowerCase()}`} aria-hidden="true">
			{code}
		</span>
	);
}

function PriceChart({ pair, interval }: { pair: MarketPair; interval: string }) {
	const offset = markets.findIndex((market) => market.symbol === pair.symbol) * 9;
	const pip = pair.decimals === 3 ? 0.1 : 0.0001;
	const bars = Array.from({ length: 42 }, (_, index) => {
		const wave = Math.sin((index + offset) * 0.47) * 28 + Math.cos((index + offset) * 0.19) * 21;
		const trend = index * (pair.changePct >= 0 ? -0.45 : 0.35);
		const close = 159 + wave + trend;
		const open = index === 0 ? close + 8 : 159 + Math.sin((index - 1 + offset) * 0.47) * 28 + Math.cos((index - 1 + offset) * 0.19) * 21 + trend;
		return {
			x: 24 + index * 18,
			open,
			close,
			high: Math.min(open, close) - (4 + ((index + offset) % 7)),
			low: Math.max(open, close) + (5 + ((index + offset) % 8)),
		};
	});

	return (
		<div className="chart-wrap">
			<div className="chart-labels" aria-hidden="true">
				<span>{formatPrice(pair.ask + pip * 16, pair.decimals)}</span>
				<span>{formatPrice(pair.ask + pip * 8, pair.decimals)}</span>
				<span>{formatPrice(pair.ask, pair.decimals)}</span>
				<span>{formatPrice(pair.bid - pip * 8, pair.decimals)}</span>
				<span>{formatPrice(pair.bid - pip * 16, pair.decimals)}</span>
			</div>
			<svg className="price-chart" viewBox="0 0 820 320" role="img" aria-label={`${pair.symbol} simulated candlestick chart, ${interval} interval`}>
				{[32, 92, 152, 212, 272].map((y) => (
					<line key={y} x1="0" x2="820" y1={y} y2={y} className="chart-grid" />
				))}
				<line x1="0" x2="820" y1="153" y2="153" className="chart-current-line" />
				{bars.map((bar, index) => {
					const rising = bar.close < bar.open;
					const top = Math.min(bar.open, bar.close);
					const height = Math.max(3, Math.abs(bar.open - bar.close));
					return (
						<g key={`${pair.symbol}-${index}`} className={rising ? "candle-up" : "candle-down"}>
							<line x1={bar.x + 5} x2={bar.x + 5} y1={bar.high} y2={bar.low} className="candle-wick" />
							<rect x={bar.x} y={top} width="10" height={height} rx="1" className="candle-body" />
						</g>
					);
				})}
			</svg>
			<div className="chart-times" aria-hidden="true">
				<span>08:00</span><span>10:00</span><span>12:00</span><span>14:00</span><span>16:00</span><span>18:00</span>
			</div>
			<div className="chart-watermark">ILLUSTRATIVE CHART</div>
		</div>
	);
}

export default function ForexTerminal() {
	const [activePair, setActivePair] = useState(markets[0]);
	const [interval, setInterval] = useState<(typeof intervals)[number]>("1H");
	const [query, setQuery] = useState("");
	const [side, setSide] = useState<"Buy" | "Sell">("Buy");
	const [size, setSize] = useState("0.10");
	const [paperPositions, setPaperPositions] = useState(startingPositions);
	const [livePositions, setLivePositions] = useState<Position[]>([]);
	const [paperLoaded, setPaperLoaded] = useState(false);
	const [orderMessage, setOrderMessage] = useState("");
	const [mode, setMode] = useState<"paper" | "live">("paper");
	const [liveStatus, setLiveStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
	const [liveBalance, setLiveBalance] = useState<number | null>(null);
	const [liveMargin, setLiveMargin] = useState<number | null>(null);
	const [liveEquity, setLiveEquity] = useState<number | null>(null);
	const [liveQuote, setLiveQuote] = useState<{ bid: number; ask: number; changePct?: number } | null>(null);
	const [orderPending, setOrderPending] = useState(false);
	const positions = mode === "live" ? livePositions : paperPositions;
	const usedMargin = mode === "live" && liveMargin !== null
		? liveMargin
		: positions.reduce((total, position) => total + position.size * marginPerLot, 0);
	const balance = mode === "live" ? liveBalance ?? 0 : accountBalance;
	const availableMargin = balance - usedMargin;
	const displayedPair = mode === "live" && liveQuote
		? { ...activePair, bid: liveQuote.bid, ask: liveQuote.ask, changePct: liveQuote.changePct ?? activePair.changePct }
		: activePair;
	const openPnl = positions.reduce((total, position) => total + position.pnl, 0);
	const equity = mode === "live" ? liveEquity ?? balance + openPnl : balance + openPnl;

	useEffect(() => {
		try {
			const saved = window.localStorage.getItem(paperStorageKey);
			if (saved) {
				const parsed: unknown = JSON.parse(saved);
				if (Array.isArray(parsed)) {
					setPaperPositions(parsed as Position[]);
				}
			}
		} catch {
			window.localStorage.removeItem(paperStorageKey);
		} finally {
			setPaperLoaded(true);
		}
	}, []);

	useEffect(() => {
		if (paperLoaded) {
			window.localStorage.setItem(paperStorageKey, JSON.stringify(paperPositions));
		}
	}, [paperLoaded, paperPositions]);

	useEffect(() => {
		if (mode !== "live") {
			setLiveStatus("idle");
			setLiveBalance(null);
			setLiveMargin(null);
			setLiveEquity(null);
			setLiveQuote(null);
			return;
		}

		let cancelled = false;
		const refreshLiveAccount = async () => {
			setLiveStatus((status) => status === "connected" ? status : "connecting");
			try {
				const resources = await Promise.all([
					fetch("/api/mt5?resource=account", { cache: "no-store" }),
					fetch("/api/mt5?resource=positions", { cache: "no-store" }),
					fetch(`/api/mt5?resource=quote&symbol=${encodeURIComponent(activePair.bridgeSymbol)}`, { cache: "no-store" }),
				]);
				const payloads = await Promise.all(resources.map(async (response) => {
					const payload = await response.json();
					if (!response.ok) {
						throw new Error(payload.error || "MT5 request failed.");
					}
					return payload;
				}));
				const account = payloads[0] as { balance?: number; marginUsed?: number; equity?: number };
				const positionsPayload = payloads[1] as { positions?: BridgePosition[] };
				const quote = payloads[2] as { bid?: number; ask?: number; changePct?: number };
				if (typeof account.balance !== "number" || typeof account.marginUsed !== "number" || !Array.isArray(positionsPayload.positions)
					|| typeof quote.bid !== "number" || typeof quote.ask !== "number"
					|| !Number.isFinite(account.balance) || account.balance < 0
					|| !Number.isFinite(account.marginUsed) || account.marginUsed < 0
					|| !Number.isFinite(quote.bid) || quote.bid <= 0 || !Number.isFinite(quote.ask) || quote.ask < quote.bid
					|| (typeof account.equity === "number" && !Number.isFinite(account.equity))
					|| (typeof quote.changePct === "number" && !Number.isFinite(quote.changePct))
					|| positionsPayload.positions.some((position) =>
						typeof position.ticket !== "string" || !/^\d{1,20}$/.test(position.ticket)
						|| typeof position.symbol !== "string"
						|| !["Buy", "Sell"].includes(position.side)
						|| !Number.isFinite(position.volume) || position.volume <= 0
						|| !Number.isFinite(position.entryPrice) || !Number.isFinite(position.profit))) {
					throw new Error("MT5 bridge returned an invalid account, position, or quote response.");
				}
				if (cancelled) return;
				setLiveBalance(account.balance);
				setLiveMargin(account.marginUsed);
				if (typeof account.equity === "number") {
					setLiveEquity(account.equity);
				}
				setLiveQuote({ bid: quote.bid, ask: quote.ask, changePct: quote.changePct });
				setLivePositions(positionsPayload.positions.map((position) => {
					const market = markets.find((item) => item.bridgeSymbol === position.symbol);
					return {
						symbol: market?.symbol ?? position.symbol,
						category: market?.category ?? "Forex",
						bridgeSymbol: position.symbol,
						ticket: position.ticket,
						side: position.side,
						size: position.volume,
						entry: position.entryPrice,
						pnl: position.profit,
					};
				}));
				setLiveStatus("connected");
				setOrderMessage("");
			} catch (error) {
				if (cancelled) return;
				setLiveStatus("error");
				setOrderMessage(error instanceof Error ? error.message : "Unable to connect to the MT5 bridge.");
			}
		};

		void refreshLiveAccount();
		const refreshTimer = window.setInterval(() => void refreshLiveAccount(), 15_000);
		return () => {
			cancelled = true;
			window.clearInterval(refreshTimer);
		};
	}, [activePair.bridgeSymbol, mode]);

	const visibleMarkets = useMemo(
		() => markets.filter((market) => `${market.symbol} ${market.name}`.toLowerCase().includes(query.toLowerCase())),
		[query],
	);

	async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const amount = Number(size);
		if (!Number.isFinite(amount) || amount <= 0 || amount > 100) {
			setOrderMessage("Enter an order size between 0.01 and 100 lots.");
			return;
		}
		if (mode === "paper" && amount * marginPerLot > availableMargin) {
			setOrderMessage("This order exceeds your available margin.");
			return;
		}

		if (mode === "live") {
			const confirmed = window.confirm(
				`Place a REAL ${side.toUpperCase()} order for ${amount.toFixed(2)} lots of ${activePair.bridgeSymbol}?`,
			);
			if (!confirmed) return;

			setOrderPending(true);
			setOrderMessage("Sending live order to MT5…");
			try {
				const response = await fetch("/api/mt5", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ symbol: activePair.bridgeSymbol, side, volume: amount, requestId: crypto.randomUUID() }),
				});
				const result = await response.json();
				if (!response.ok) {
					throw new Error(result.error || "The MT5 bridge rejected the order.");
				}
				setOrderMessage(`Live order accepted by MT5${result.orderId ? ` (ticket ${result.orderId})` : ""}.`);
			} catch (error) {
				setOrderMessage(error instanceof Error ? error.message : "Unable to place the live order.");
			} finally {
				setOrderPending(false);
			}
			return;
		}

		setPaperPositions((current) => [
			{
				symbol: activePair.symbol,
				category: activePair.category,
				bridgeSymbol: activePair.bridgeSymbol,
				side,
				size: amount,
				entry: side === "Buy" ? activePair.ask : activePair.bid,
				pnl: 0,
			},
			...current,
		]);
		setOrderMessage(`Paper ${side.toLowerCase()} order placed for ${amount.toFixed(2)} lots of ${activePair.symbol}.`);
	}

	async function closePosition(position: Position) {
		if (mode === "paper") {
			setPaperPositions((current) => current.filter((item) => item !== position));
			setOrderMessage(`Paper position in ${position.symbol} closed.`);
			return;
		}

		if (!position.ticket || !window.confirm(`Close REAL MT5 position ${position.ticket} (${position.symbol})?`)) {
			return;
		}

		setOrderPending(true);
		try {
			const response = await fetch(`/api/mt5?ticket=${encodeURIComponent(position.ticket)}`, { method: "DELETE" });
			const result = await response.json();
			if (!response.ok) {
				throw new Error(result.error || "The MT5 bridge rejected the close request.");
			}
			setLivePositions((current) => current.filter((item) => item !== position));
			setOrderMessage(`Live MT5 position ${position.ticket} closed.`);
		} catch (error) {
			setOrderMessage(error instanceof Error ? error.message : "Unable to close the live position.");
		} finally {
			setOrderPending(false);
		}
	}

	return (
		<div className="terminal-shell">
			<aside className="terminal-sidebar">
				<a className="brand-lockup" href="#overview" aria-label="PIP BRIDGE-FX home">
					<span className="brand-symbol">p<span>.</span></span>
					<span className="brand-name">PIP<span>BRIDGE-FX</span></span>
				</a>
				<div className="workspace-label">WORKSPACE</div>
				<nav className="side-nav" aria-label="Main navigation">
					<a className="side-link active" href="#overview"><LayoutDashboard size={17} /> Overview</a>
					<a className="side-link" href="#markets"><LineChart size={17} /> Markets</a>
					<a className="side-link" href="#positions"><Wallet size={17} /> Portfolio <span className="nav-count">{positions.length}</span></a>
				</nav>
				<div className="sidebar-bottom">
					<div className="account-card">
						<div className="account-icon"><ShieldCheck size={17} /></div>
						<div><strong>{mode === "paper" ? "Paper account" : "MT5 account"}</strong><span>{mode === "paper" ? "Practice mode is on" : liveStatus === "connected" ? "Live connection active" : "Connection required"}</span></div>
						<span className={`online-dot ${mode === "live" && liveStatus !== "connected" ? "offline-dot" : ""}`} />
					</div>
					<a className="side-link" href="#help"><CircleHelp size={17} /> Help center</a>
					<div className="profile-button">
						<span className="profile-avatar">JD</span>
						<span className="profile-copy"><strong>Jordan Davis</strong><small>Personal account</small></span>
						<Settings2 size={16} className="profile-settings" />
					</div>
				</div>
			</aside>

			<div className="terminal-main">
				<header className="topbar">
					<div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
					<div className="topbar-actions">
						<span className="market-status"><span className={`online-dot ${mode === "live" && liveStatus !== "connected" ? "offline-dot" : ""}`} /> {mode === "live" ? liveStatus === "connected" ? "MT5 connected" : liveStatus === "connecting" ? "Connecting to MT5" : "MT5 unavailable" : "Paper account"}</span>
						<span className="topbar-divider" />
						<span className="icon-button" aria-label="Notifications"><Bell size={17} /><i /></span>
						<a className="help-button" href="#risk-disclosure"><CircleHelp size={16} /> Help</a>
						<button
							type="button"
							className={`demo-pill mode-toggle ${mode === "live" ? "live-mode-pill" : ""}`}
							onClick={() => { setMode((current) => current === "paper" ? "live" : "paper"); setOrderMessage(""); }}
							aria-label={`Switch to ${mode === "paper" ? "live MT5" : "paper"} trading`}
							disabled={orderPending}
						>
							<span className="online-dot" /> {mode === "paper" ? "Paper mode" : "Live MT5"} <ChevronDown size={14} />
						</button>
					</div>
				</header>

				<main className="terminal-content" id="overview">
					<div className="page-heading">
						<div>
							<div className="eyebrow"><Globe2 size={13} /> YOUR MARKETS, AT A GLANCE</div>
							<h1>Good morning, Jordan <span>✦</span></h1>
							<p>Here’s what’s happening with your portfolio today.</p>
						</div>
						<div className="heading-date"><Clock3 size={15} /> Tuesday, 15 December <span className="timezone">UTC</span></div>
					</div>

					<section className="metrics-grid" aria-label="Account summary">
						<article className="metric-card balance-card">
							<div className="metric-top"><span>Account balance</span><span className="metric-icon"><Wallet size={16} /></span></div>
							<div className="metric-value">${balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
							<div className="metric-foot"><span className="metric-neutral">{mode === "paper" ? "PAPER USD" : "MT5 USD"}</span><span>{mode === "paper" ? "Simulated balance" : liveStatus === "connected" ? "Live account" : "Waiting for bridge"}</span></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Open P&amp;L</span><span className="metric-icon positive-icon"><ArrowUpRight size={16} /></span></div>
							<div className={`metric-value ${openPnl >= 0 ? "positive-text" : "negative-text"}`}>{openPnl >= 0 ? "+" : "-"}${Math.abs(openPnl).toFixed(2)}</div>
							<div className="metric-foot"><span className={`change-chip ${openPnl >= 0 ? "positive-chip" : "negative-chip"}`}>{positions.length} open</span><span>Unrealized P&amp;L</span></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Used margin</span><span className="metric-icon"><Activity size={16} /></span></div>
							<div className="metric-value">${usedMargin.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
							<div className="metric-foot"><span>Available margin</span><strong>${availableMargin.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Estimated equity</span><span className="metric-icon"><Activity size={16} /></span></div>
							<div className="metric-value">${equity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
							<div className="metric-foot"><span>Balance + open P&amp;L</span><span>{mode === "live" ? "MT5 account" : "Paper account"}</span></div>
						</article>
					</section>

					<div className="trading-grid">
						<section className="panel chart-panel" aria-label="Price chart">
							<div className="chart-panel-head">
								<div className="pair-heading">
									<div className="pair-marks"><CurrencyMark code={displayedPair.base} /><CurrencyMark code={displayedPair.quote} /></div>
									<div><div className="pair-title">{displayedPair.symbol}<span className="pair-chevron"><ChevronDown size={14} /></span></div><div className="pair-subtitle">{displayedPair.name}</div></div>
									<span className="market-tag">{displayedPair.category}</span>
								</div>
								<div className="chart-tools">
									<div className="interval-tabs" aria-label="Chart interval">
										{intervals.map((option) => (
											<button type="button" key={option} className={interval === option ? "interval active-interval" : "interval"} onClick={() => setInterval(option)}>{option}</button>
										))}
									</div>
									<span className="chart-tool-button" aria-hidden="true"><Settings2 size={16} /></span>
								</div>
							</div>
							<div className="quote-strip">
								<div><span>SELL</span><strong>{formatPrice(displayedPair.bid, displayedPair.decimals)}</strong></div>
								<div className="quote-spread"><span>SPREAD</span><strong>{(displayedPair.ask - displayedPair.bid).toFixed(displayedPair.decimals)}</strong></div>
								<div><span>BUY</span><strong>{formatPrice(displayedPair.ask, displayedPair.decimals)}</strong></div>
								<span className={`quote-change ${displayedPair.changePct >= 0 ? "positive-text" : "negative-text"}`}>
									{displayedPair.changePct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
									{displayedPair.changePct > 0 ? "+" : ""}{displayedPair.changePct.toFixed(2)}%
								</span>
							</div>
							<PriceChart pair={displayedPair} interval={interval} />
							<div className="chart-footer"><span><span className="live-dot" /> {mode === "live" && liveQuote ? "MT5 live quote" : "Paper market quote"}</span><span>Illustrative chart · not historical price data</span></div>
						</section>

						<section className="panel order-panel" aria-labelledby="order-title">
							<div className="panel-heading"><div><h2 id="order-title">Quick trade</h2><p>{mode === "paper" ? "Place a paper order" : "Place a real MT5 order"}</p></div><span className="icon-button subtle-button" aria-hidden="true"><Settings2 size={16} /></span></div>
							<div className="trade-pair-select">
								<div className="pair-marks small-marks"><CurrencyMark code={displayedPair.base} /><CurrencyMark code={displayedPair.quote} /></div>
								<div><strong>{displayedPair.symbol}</strong><span>{displayedPair.name}</span></div>
								<span className="trade-current-price">{formatPrice(displayedPair.ask, displayedPair.decimals)}</span>
							</div>
							<form className="order-form" onSubmit={placeOrder}>
								<label className="form-label">Order type</label>
								<div className="order-type" aria-label="Trade direction">
									<button type="button" className={side === "Buy" ? "direction-button buy-direction selected-buy" : "direction-button"} onClick={() => { setSide("Buy"); setOrderMessage(""); }}><ArrowUpRight size={15} /> Buy</button>
									<button type="button" className={side === "Sell" ? "direction-button sell-direction selected-sell" : "direction-button"} onClick={() => { setSide("Sell"); setOrderMessage(""); }}><ArrowDownRight size={15} /> Sell</button>
								</div>
								<label className="form-label" htmlFor="order-size">Trade size <span>Lots</span></label>
								<div className="size-input-wrap"><input id="order-size" type="number" min="0.01" max="100" step="0.01" value={size} onChange={(event) => { setSize(event.target.value); setOrderMessage(""); }} required /><span>LOTS</span></div>
								<div className="size-presets">{["0.01", "0.10", "0.50", "1.00"].map((amount) => <button key={amount} type="button" className={size === amount ? "size-preset selected-preset" : "size-preset"} onClick={() => setSize(amount)}>{amount}</button>)}</div>
								<div className="order-estimate"><span>{mode === "paper" ? "Estimated margin" : "Margin check"}</span><strong>{mode === "paper" ? `$${(Number(size || 0) * marginPerLot).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "By MT5 broker"}</strong></div>
								<button className={side === "Buy" ? "submit-order buy-submit" : "submit-order sell-submit"} type="submit" disabled={orderPending || (mode === "live" && liveStatus !== "connected")}>{orderPending ? "Submitting order…" : mode === "paper" ? `${side} ${displayedPair.symbol}` : `Place live ${side.toLowerCase()} order`}<ArrowUpRight size={16} /></button>
								<p className="order-disclaimer" id="risk-disclosure"><ShieldCheck size={13} /> {mode === "paper" ? "Paper only. No real trades are executed." : "Real funds at risk. Each live order requires confirmation."}</p>
								{orderMessage && <p className={liveStatus === "error" || orderMessage.startsWith("Enter") || orderMessage.startsWith("This order") || (mode === "live" && !orderMessage.startsWith("Live order accepted") && !orderMessage.startsWith("Live MT5 position") && orderMessage !== "Sending live order to MT5…") ? "order-feedback error-feedback" : "order-feedback"} role="status">{orderMessage}</p>}
							</form>
						</section>
					</div>

					<div className="lower-grid">
						<section className="panel positions-panel" id="positions">
							<div className="panel-heading positions-heading"><div><h2>Open positions <span className="position-count">{positions.length}</span></h2><p>{mode === "paper" ? "Paper trades on your account" : "Positions from your MT5 account"}</p></div><a className="view-all" href="#positions">View all <ArrowUpRight size={14} /></a></div>
							<div className="table-scroll"><table className="positions-table">
								<thead><tr><th>Instrument</th><th>Side</th><th>Size</th><th>Entry price</th><th>{mode === "live" ? "Current quote*" : "Market price"}</th><th>Unrealized P&amp;L</th><th>Action</th></tr></thead>
								<tbody>{positions.slice(0, 4).map((position, index) => {
									const market = markets.find((item) => item.symbol === position.symbol) ?? displayedPair;
									return <tr key={`${position.symbol}-${position.side}-${index}`}>
										<td><div className="table-pair"><span className="table-pair-icon">{position.symbol.slice(0, 2)}</span><strong>{position.symbol}</strong></div></td>
										<td><span className={position.side === "Buy" ? "side-badge buy-badge" : "side-badge sell-badge"}>{position.side}</span></td>
										<td>{position.size.toFixed(2)} lots</td><td>{formatPrice(position.entry, market.decimals)}</td>
										<td>{formatPrice(market.bid, market.decimals)}</td>
										<td className={position.pnl >= 0 ? "positive-text" : "negative-text"}>{position.pnl >= 0 ? "+" : ""}${position.pnl.toFixed(2)}</td>
										<td><button className="position-close" type="button" disabled={orderPending} onClick={() => void closePosition(position)}>Close</button></td>
									</tr>;
								})}</tbody>
							</table></div>
							{mode === "live" && <p className="chart-footer">*MT5 quote for the selected symbol only; other reference prices may be stale.</p>}
							{mode === "live" && <p className="chart-footer">*MT5 quote for the selected symbol only; other reference prices may be stale.</p>}
						</section>
						<section className="panel watchlist-panel" id="markets">
							<div className="panel-heading watchlist-heading"><div><h2>Market watch</h2><p>Forex and crypto markets</p></div><span className="icon-button subtle-button" aria-hidden="true"><Settings2 size={16} /></span></div>
							<label className="market-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search markets" aria-label="Search markets" /><kbd>⌘ K</kbd></label>
							<div className="watchlist">
								{visibleMarkets.length === 0 ? <p className="empty-search">No pairs match that search.</p> : visibleMarkets.map((market) => (
									<button type="button" key={market.symbol} className={activePair.symbol === market.symbol ? "watch-row selected-watch" : "watch-row"} onClick={() => setActivePair(market)}>
										<span className="pair-marks watch-marks"><CurrencyMark code={market.base} /><CurrencyMark code={market.quote} /></span>
										<span className="watch-pair"><strong>{market.symbol}</strong><small>{market.name}</small></span>
										<span className="watch-quote"><strong>{formatPrice(mode === "live" && market.symbol === activePair.symbol ? displayedPair.bid : market.bid, market.decimals)}</strong><small className={(mode === "live" && market.symbol === activePair.symbol ? displayedPair.changePct : market.changePct) >= 0 ? "positive-text" : "negative-text"}>{(mode === "live" && market.symbol === activePair.symbol ? displayedPair.changePct : market.changePct) > 0 ? "+" : ""}{(mode === "live" && market.symbol === activePair.symbol ? displayedPair.changePct : market.changePct).toFixed(2)}%</small></span>
									</button>
								))}
							</div>
							<div className="watchlist-foot"><span><span className="live-dot" /> {mode === "live" ? "Selected MT5 quote · other prices indicative" : "Paper quotes"}</span><span>{markets.length} markets</span></div>
						</section>
					</div>
					<footer className="terminal-footer"><span>© 2026 PIP BRIDGE-FX</span><span>{mode === "live" ? "Trading involves significant risk. Check broker symbols and lot sizes before placing orders." : "Paper trading only. Quotes and account values are simulated."}</span><a href="#risk-disclosure">Risk disclosure</a></footer>
				</main>
			</div>
		</div>
	);
}
