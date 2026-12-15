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
import { useMemo, useState } from "react";

type MarketPair = {
	symbol: string;
	name: string;
	base: string;
	quote: string;
	bid: number;
	ask: number;
	change: number;
	changePct: number;
	decimals: number;
};

const markets: MarketPair[] = [
	{ symbol: "EUR/USD", name: "Euro / US Dollar", base: "EU", quote: "US", bid: 1.08426, ask: 1.08438, change: 0.00142, changePct: 0.13, decimals: 5 },
	{ symbol: "GBP/USD", name: "British Pound / US Dollar", base: "GB", quote: "US", bid: 1.27184, ask: 1.27201, change: -0.00218, changePct: -0.17, decimals: 5 },
	{ symbol: "USD/JPY", name: "US Dollar / Japanese Yen", base: "US", quote: "JP", bid: 149.385, ask: 149.401, change: 0.236, changePct: 0.16, decimals: 3 },
	{ symbol: "AUD/USD", name: "Australian Dollar / US Dollar", base: "AU", quote: "US", bid: 0.65417, ask: 0.65431, change: 0.00086, changePct: 0.13, decimals: 5 },
	{ symbol: "USD/CHF", name: "US Dollar / Swiss Franc", base: "US", quote: "CH", bid: 0.89734, ask: 0.89749, change: -0.00113, changePct: -0.13, decimals: 5 },
];

type Position = {
	symbol: string;
	side: "Buy" | "Sell";
	size: number;
	entry: number;
	pnl: number;
};

const startingPositions: Position[] = [
	{ symbol: "GBP/USD", side: "Buy", size: 0.8, entry: 1.26982, pnl: 40.4 },
	{ symbol: "USD/JPY", side: "Sell", size: 0.2, entry: 149.612, pnl: 15.1 },
];

const intervals = ["15m", "1H", "4H", "1D"] as const;
const accountBalance = 24680.5;
const marginPerLot = 1240;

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
			<div className="chart-watermark">DEMO PRICE DATA</div>
		</div>
	);
}

export default function ForexTerminal() {
	const [activePair, setActivePair] = useState(markets[0]);
	const [interval, setInterval] = useState<(typeof intervals)[number]>("1H");
	const [query, setQuery] = useState("");
	const [side, setSide] = useState<"Buy" | "Sell">("Buy");
	const [size, setSize] = useState("0.10");
	const [positions, setPositions] = useState(startingPositions);
	const [orderMessage, setOrderMessage] = useState("");
	const usedMargin = positions.reduce((total, position) => total + position.size * marginPerLot, 0);
	const availableMargin = accountBalance - usedMargin;

	const visibleMarkets = useMemo(
		() => markets.filter((market) => `${market.symbol} ${market.name}`.toLowerCase().includes(query.toLowerCase())),
		[query],
	);

	function placeDemoOrder(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const amount = Number(size);
		if (!Number.isFinite(amount) || amount <= 0 || amount > 100) {
			setOrderMessage("Enter a demo order size between 0.01 and 100 lots.");
			return;
		}
		if (amount * marginPerLot > availableMargin) {
			setOrderMessage("This demo order exceeds your available margin.");
			return;
		}

		setPositions((current) => [
			{
				symbol: activePair.symbol,
				side,
				size: amount,
				entry: side === "Buy" ? activePair.ask : activePair.bid,
				pnl: 0,
			},
			...current,
		]);
		setOrderMessage(`Demo ${side.toLowerCase()} order placed for ${amount.toFixed(2)} lots of ${activePair.symbol}.`);
	}

	return (
		<div className="terminal-shell">
			<aside className="terminal-sidebar">
				<a className="brand-lockup" href="#overview" aria-label="Pipwise home">
					<span className="brand-symbol">p<span>.</span></span>
					<span className="brand-name">pipwise<span>markets</span></span>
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
						<div><strong>Demo account</strong><span>Practice mode is on</span></div>
						<span className="online-dot" />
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
						<span className="market-status"><span className="online-dot" /> Market open</span>
						<span className="topbar-divider" />
						<span className="icon-button" aria-label="Notifications"><Bell size={17} /><i /></span>
						<a className="help-button" href="#risk-disclosure"><CircleHelp size={16} /> Help</a>
						<span className="demo-pill"><span className="online-dot" /> Demo mode <ChevronDown size={14} /></span>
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
							<div className="metric-value">${accountBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
							<div className="metric-foot"><span className="metric-neutral">DEMO USD</span><span>Updated just now</span></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Open P&amp;L</span><span className="metric-icon positive-icon"><ArrowUpRight size={16} /></span></div>
							<div className="metric-value positive-text">+$55<span>.50</span></div>
							<div className="metric-foot"><span className="change-chip positive-chip"><ArrowUpRight size={12} /> 0.23%</span><span>Across 2 positions</span></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Used margin</span><span className="metric-icon"><Activity size={16} /></span></div>
							<div className="metric-value">${usedMargin.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
							<div className="metric-foot"><span>Available margin</span><strong>${availableMargin.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
						</article>
						<article className="metric-card">
							<div className="metric-top"><span>Win rate</span><span className="metric-icon"><Activity size={16} /></span></div>
							<div className="metric-value">68<span>%</span></div>
							<div className="metric-foot"><span>Last 30 days</span><span className="win-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></span></div>
						</article>
					</section>

					<div className="trading-grid">
						<section className="panel chart-panel" aria-label="Price chart">
							<div className="chart-panel-head">
								<div className="pair-heading">
									<div className="pair-marks"><CurrencyMark code={activePair.base} /><CurrencyMark code={activePair.quote} /></div>
									<div><div className="pair-title">{activePair.symbol}<span className="pair-chevron"><ChevronDown size={14} /></span></div><div className="pair-subtitle">{activePair.name}</div></div>
									<span className="market-tag">Forex</span>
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
								<div><span>SELL</span><strong>{formatPrice(activePair.bid, activePair.decimals)}</strong></div>
								<div className="quote-spread"><span>SPREAD</span><strong>{(activePair.ask - activePair.bid).toFixed(activePair.decimals)}</strong></div>
								<div><span>BUY</span><strong>{formatPrice(activePair.ask, activePair.decimals)}</strong></div>
								<span className={`quote-change ${activePair.changePct >= 0 ? "positive-text" : "negative-text"}`}>
									{activePair.changePct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
									{activePair.changePct > 0 ? "+" : ""}{activePair.changePct.toFixed(2)}%
								</span>
							</div>
							<PriceChart pair={activePair} interval={interval} />
							<div className="chart-footer"><span><span className="live-dot" /> Simulated market data</span><span>Prices shown for demonstration only</span></div>
						</section>

						<section className="panel order-panel" aria-labelledby="order-title">
							<div className="panel-heading"><div><h2 id="order-title">Quick trade</h2><p>Place a demo order</p></div><span className="icon-button subtle-button" aria-hidden="true"><Settings2 size={16} /></span></div>
							<div className="trade-pair-select">
								<div className="pair-marks small-marks"><CurrencyMark code={activePair.base} /><CurrencyMark code={activePair.quote} /></div>
								<div><strong>{activePair.symbol}</strong><span>{activePair.name}</span></div>
								<span className="trade-current-price">{formatPrice(activePair.ask, activePair.decimals)}</span>
							</div>
							<form className="order-form" onSubmit={placeDemoOrder}>
								<label className="form-label">Order type</label>
								<div className="order-type" aria-label="Trade direction">
									<button type="button" className={side === "Buy" ? "direction-button buy-direction selected-buy" : "direction-button"} onClick={() => { setSide("Buy"); setOrderMessage(""); }}><ArrowUpRight size={15} /> Buy</button>
									<button type="button" className={side === "Sell" ? "direction-button sell-direction selected-sell" : "direction-button"} onClick={() => { setSide("Sell"); setOrderMessage(""); }}><ArrowDownRight size={15} /> Sell</button>
								</div>
								<label className="form-label" htmlFor="order-size">Trade size <span>Lots</span></label>
								<div className="size-input-wrap"><input id="order-size" type="number" min="0.01" max="100" step="0.01" value={size} onChange={(event) => { setSize(event.target.value); setOrderMessage(""); }} required /><span>LOTS</span></div>
								<div className="size-presets">{["0.01", "0.10", "0.50", "1.00"].map((amount) => <button key={amount} type="button" className={size === amount ? "size-preset selected-preset" : "size-preset"} onClick={() => setSize(amount)}>{amount}</button>)}</div>
								<div className="order-estimate"><span>Estimated margin</span><strong>${(Number(size || 0) * 1240).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
								<button className={side === "Buy" ? "submit-order buy-submit" : "submit-order sell-submit"} type="submit">{side === "Buy" ? "Buy" : "Sell"} {activePair.symbol}<ArrowUpRight size={16} /></button>
								<p className="order-disclaimer" id="risk-disclosure"><ShieldCheck size={13} /> Demo only. No real trades are executed.</p>
								{orderMessage && 								<p className={orderMessage.startsWith("Enter") || orderMessage.startsWith("This demo") ? "order-feedback error-feedback" : "order-feedback"} role="status">{orderMessage}</p>}
							</form>
						</section>
					</div>

					<div className="lower-grid">
						<section className="panel positions-panel" id="positions">
							<div className="panel-heading positions-heading"><div><h2>Open positions <span className="position-count">{positions.length}</span></h2><p>Monitor your active demo trades</p></div><a className="view-all" href="#positions">View all <ArrowUpRight size={14} /></a></div>
							<div className="table-scroll"><table className="positions-table">
								<thead><tr><th>Instrument</th><th>Side</th><th>Size</th><th>Entry price</th><th>Market price</th><th>Unrealized P&amp;L</th></tr></thead>
								<tbody>{positions.slice(0, 4).map((position, index) => {
									const market = markets.find((item) => item.symbol === position.symbol) ?? activePair;
									return <tr key={`${position.symbol}-${position.side}-${index}`}>
										<td><div className="table-pair"><span className="table-pair-icon">{position.symbol.slice(0, 2)}</span><strong>{position.symbol}</strong></div></td>
										<td><span className={position.side === "Buy" ? "side-badge buy-badge" : "side-badge sell-badge"}>{position.side}</span></td>
										<td>{position.size.toFixed(2)} lots</td><td>{formatPrice(position.entry, market.decimals)}</td>
										<td>{formatPrice(market.bid, market.decimals)}</td>
										<td className={position.pnl >= 0 ? "positive-text" : "negative-text"}>{position.pnl >= 0 ? "+" : ""}${position.pnl.toFixed(2)}</td>
									</tr>;
								})}</tbody>
							</table></div>
						</section>
						<section className="panel watchlist-panel" id="markets">
							<div className="panel-heading watchlist-heading"><div><h2>Market watch</h2><p>Popular currency pairs</p></div><span className="icon-button subtle-button" aria-hidden="true"><Settings2 size={16} /></span></div>
							<label className="market-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search markets" aria-label="Search markets" /><kbd>⌘ K</kbd></label>
							<div className="watchlist">
								{visibleMarkets.length === 0 ? <p className="empty-search">No pairs match that search.</p> : visibleMarkets.map((market) => (
									<button type="button" key={market.symbol} className={activePair.symbol === market.symbol ? "watch-row selected-watch" : "watch-row"} onClick={() => setActivePair(market)}>
										<span className="pair-marks watch-marks"><CurrencyMark code={market.base} /><CurrencyMark code={market.quote} /></span>
										<span className="watch-pair"><strong>{market.symbol}</strong><small>{market.name}</small></span>
										<span className="watch-quote"><strong>{formatPrice(market.bid, market.decimals)}</strong><small className={market.changePct >= 0 ? "positive-text" : "negative-text"}>{market.changePct > 0 ? "+" : ""}{market.changePct.toFixed(2)}%</small></span>
									</button>
								))}
							</div>
							<div className="watchlist-foot"><span><span className="live-dot" /> Demo quotes</span><span>5 pairs</span></div>
						</section>
					</div>
					<footer className="terminal-footer"><span>© 2026 Pipwise Markets</span><span>Forex trading involves significant risk. This is a simulated demo environment.</span><a href="#help">Risk disclosure</a></footer>
				</main>
			</div>
		</div>
	);
}
