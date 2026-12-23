// ============================================================
// CONFIGURATION GÉNÉRALE
// ============================================================

let currentTimeframe = 'daily';
let chartInstances = {};

const purchaseMarketPrices = {};
const previewSettings = {};

let portfolioMarket = {
    prices: null,
    updatedAt: null,
    status: 'loading'
};

let portfolioRequestInFlight = false;

const DCA_ASSETS = {
    ETH: {
        id: 'ethereum',
        name: 'Ethereum',
        color: '#627eea',
        textColor: 'text-blue-300'
    },
    SOL: {
        id: 'solana',
        name: 'Solana',
        color: '#14b8a6',
        textColor: 'text-teal-300'
    },
    HYPE: {
        id: 'hyperliquid',
        name: 'Hyperliquid',
        color: '#34d399',
        textColor: 'text-emerald-300'
    }
};

// ============================================================
// FORMATAGE
// ============================================================

function formatEUR(value) {

    if (!Number.isFinite(value)) return '—';

    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR'
    }).format(value);
}

function formatUSD(value) {

    if (!Number.isFinite(value)) return '—';

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
}

function formatSignedEUR(value) {

    if (!Number.isFinite(value)) return '—';

    return (value >= 0 ? '+' : '-')
        + formatEUR(Math.abs(value));
}

function formatROI(value) {

    return Number.isFinite(value)
        ? value.toFixed(2) + '% ROI'
        : 'ROI indisponible';
}

function formatDate(date) {

    return new Date(date + 'T12:00:00')
        .toLocaleDateString('fr-FR');
}

function pnlColor(value) {

    if (!Number.isFinite(value)) {
        return 'text-slate-400';
    }

    return value >= 0
        ? 'text-emerald-400'
        : 'text-red-400';
}

// ============================================================
// PRIX DES CRYPTOMONNAIES
// ============================================================

function updateTickerUI(symbol, price, change24h) {

    if (!Number.isFinite(price) || price <= 0) return;

    purchaseMarketPrices[symbol] = {
        price,
        updatedAt: Date.now()
    };

    const priceEl =
        document.getElementById(`price-${symbol}`);

    const changeEl =
        document.getElementById(`change-${symbol}`);

    if (priceEl) {
        priceEl.textContent = formatUSD(price);
    }

    if (changeEl && Number.isFinite(change24h)) {

        changeEl.textContent =
            `${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%`;

        changeEl.className = `
            text-[11px] px-1.5 py-0.5 rounded
            ${change24h >= 0
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-red-500/15 text-red-400'}
        `;
    }
}

function updateTickerTime() {

    const el = document.getElementById('ticker-updated');

    if (el) {
        el.textContent = 'USD • ' +
            new Date().toLocaleTimeString('fr-FR');
    }
}

async function fetchCryptoPrices() {

    try {

        const symbols = encodeURIComponent(
            '["BTCUSDT","ETHUSDT","SOLUSDT"]'
        );

        const response = await fetch(
            `https://api.binance.com/api/v3/ticker/24hr?symbols=${symbols}`
        );

        if (!response.ok) {
            throw new Error('Binance indisponible');
        }

        const data = await response.json();

        const map = {
            BTCUSDT: 'BTC',
            ETHUSDT: 'ETH',
            SOLUSDT: 'SOL'
        };

        data.forEach(item => {

            if (map[item.symbol]) {

                updateTickerUI(
                    map[item.symbol],
                    Number(item.lastPrice),
                    Number(item.priceChangePercent)
                );
            }
        });

        updateTickerTime();

    } catch (error) {

        try {

            const response = await fetch(
                'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true'
            );

            if (!response.ok) {
                throw new Error('CoinGecko indisponible');
            }

            const data = await response.json();

            const assets = {
                bitcoin: 'BTC',
                ethereum: 'ETH',
                solana: 'SOL'
            };

            Object.entries(assets).forEach(([id, symbol]) => {

                if (data[id]) {

                    updateTickerUI(
                        symbol,
                        Number(data[id].usd),
                        Number(data[id].usd_24h_change)
                    );
                }
            });

            updateTickerTime();

        } catch (error) {

            console.warn(
                'Impossible de récupérer les prix',
                error
            );
        }
    }

    updateDCAPurchaseStatuses();
}

// ============================================================
// PRIX RÉELS EN EUROS
// ============================================================

async function fetchPortfolioPrices() {

    if (portfolioRequestInFlight) return;

    portfolioRequestInFlight = true;

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        12000
    );

    try {

        const response = await fetch(
            'https://api.coingecko.com/api/v3/simple/price' +
            '?ids=ethereum,solana,hyperliquid' +
            '&vs_currencies=eur,usd' +
            '&include_24hr_change=true' +
            '&include_last_updated_at=true',
            {
                cache: 'no-store',
                signal: controller.signal
            }
        );

        if (!response.ok) {
            throw new Error(
                'CoinGecko indisponible : ' + response.status
            );
        }

        const data = await response.json();

        const prices = {};
        const timestamps = [];

        for (const [symbol, asset] of Object.entries(DCA_ASSETS)) {

            const quote = data[asset.id];

            if (
                !quote ||
                !Number.isFinite(quote.eur) ||
                quote.eur <= 0
            ) {
                throw new Error(
                    'Cours EUR indisponible : ' + symbol
                );
            }

            prices[symbol] = quote.eur;

            if (Number.isFinite(quote.last_updated_at)) {

                timestamps.push(
                    quote.last_updated_at * 1000
                );
            }

            if (Number.isFinite(quote.usd)) {

                updateTickerUI(
                    symbol,
                    quote.usd,
                    Number(quote.usd_24h_change)
                );
            }
        }

        const updatedAt = timestamps.length
            ? Math.min(...timestamps)
            : Date.now();

        portfolioMarket = {
            prices,
            updatedAt,
            status: Date.now() - updatedAt > 300000
                ? 'stale'
                : 'live'
        };

        updateTickerTime();

    } catch (error) {

        portfolioMarket.status =
            portfolioMarket.prices
                ? 'stale'
                : 'error';

        console.warn(
            'Valorisation DCA indisponible',
            error
        );

    } finally {

        clearTimeout(timeout);

        portfolioRequestInFlight = false;

        renderGlobalIndividualWallets();
        renderDCAWallets();
    }
}

// ============================================================
// FEAR & GREED INDEX
// ============================================================

async function fetchFearAndGreed() {

    try {

        const response = await fetch(
            'https://api.alternative.me/fng/?limit=1'
        );

        if (!response.ok) return;

        const data = await response.json();

        const item = data.data?.[0];

        if (!item) return;

        const value = Number(item.value);

        const el = document.getElementById('fng-value');

        if (el) {

            el.textContent =
                `${value}/100 (${item.value_classification})`;

            el.className =
                value >= 60
                    ? 'text-emerald-400'
                    : value <= 35
                        ? 'text-red-400'
                        : 'text-amber-400';
        }

    } catch (error) {

        console.warn('Fear & Greed indisponible');
    }
}

// ============================================================
// VALORISATION DU PORTEFEUILLE
// ============================================================

function getHoldingsValue(wallet) {

    if (!wallet.holdings || !portfolioMarket.prices) {
        return NaN;
    }

    const entries = Object.entries(wallet.holdings);

    const valid = entries.every(([symbol, quantity]) =>
        Number.isFinite(quantity) &&
        quantity >= 0 &&
        Number.isFinite(portfolioMarket.prices[symbol]) &&
        portfolioMarket.prices[symbol] > 0
    );

    if (!valid) return NaN;

    return entries.reduce(
        (sum, [symbol, quantity]) =>
            sum + quantity * portfolioMarket.prices[symbol],
        0
    );
}

function executedPurchaseTotal(plan) {

    return plan.schedule
        .filter(step => step.executed)
        .reduce(
            (sum, step) => sum + Number(step.amount),
            0
        );
}

// ============================================================
// CALCUL DES STATISTIQUES
// ============================================================

function getWalletTotals(wallet) {

    wallet = wallet || {};

    const initial = Number(wallet.initialCapital || 0);

    const deposits = (wallet.deposits || [])
        .reduce(
            (sum, item) => sum + Number(item.amount),
            0
        );

    const withdrawals = (wallet.withdrawals || [])
        .reduce(
            (sum, item) => sum + Number(item.amount),
            0
        );

    const entries = wallet.dailyPnL || [];

    let pnl = entries.reduce(
        (sum, item) => sum + Number(item.pnl),
        0
    );

    const invested = initial + deposits;

    let current = Math.max(
        0,
        invested - withdrawals + pnl
    );

    // Pour Raphaël et Matteo, le capital DCA est calculé
    // directement à partir des quantités et des prix EUR.

    if (wallet.holdings) {

        current = getHoldingsValue(wallet);

        pnl = current + withdrawals - invested;
    }

    const roi = invested > 0
        ? pnl / invested * 100
        : 0;

    let bestDay = 0;
    let peak = 0;
    let cumulativePnL = 0;
    let maxDrawdown = 0;

    [...entries]
        .sort((a, b) => a.date.localeCompare(b.date))
        .forEach(item => {

            const value = Number(item.pnl);

            bestDay = Math.max(bestDay, value);

            cumulativePnL += value;

            peak = Math.max(peak, cumulativePnL);

            maxDrawdown = Math.max(
                maxDrawdown,
                peak - cumulativePnL
            );
        });

    const wins =
        entries.filter(item => item.pnl > 0).length;

    const losses =
        entries.filter(item => item.pnl < 0).length;

    const winRate = wins + losses > 0
        ? wins / (wins + losses) * 100
        : 0;

    return {
        initial,
        deposits,
        withdrawals,
        invested,
        pnl,
        current,
        roi,
        bestDay,
        maxDrawdown,
        winRate
    };
}

// ============================================================
// DAILY / WEEKLY / MONTHLY
// ============================================================

function getISOWeekKey(dateString) {

    const [year, month, day] =
        dateString.split('-').map(Number);

    const date = new Date(
        Date.UTC(year, month - 1, day)
    );

    const dayNumber = date.getUTCDay() || 7;

    date.setUTCDate(
        date.getUTCDate() + 4 - dayNumber
    );

    const yearStart = new Date(
        Date.UTC(date.getUTCFullYear(), 0, 1)
    );

    const week = Math.ceil(
        (((date - yearStart) / 86400000) + 1) / 7
    );

    return `${date.getUTCFullYear()}-S${String(week).padStart(2, '0')}`;
}

function getPeriodKey(date) {

    if (currentTimeframe === 'weekly') {
        return getISOWeekKey(date);
    }

    if (currentTimeframe === 'monthly') {
        return date.slice(0, 7);
    }

    return date;
}

function aggregateWalletPeriods(wallet) {

    const periods = {};

    function getPeriod(date) {

        const key = getPeriodKey(date);

        if (!periods[key]) {

            periods[key] = {
                pnl: 0,
                deposit: 0,
                withdrawal: 0
            };
        }

        return periods[key];
    }

    (wallet.dailyPnL || []).forEach(item => {

        getPeriod(item.date).pnl += Number(item.pnl);
    });

    (wallet.deposits || []).forEach(item => {

        getPeriod(item.date).deposit += Number(item.amount);
    });

    (wallet.withdrawals || []).forEach(item => {

        getPeriod(item.date).withdrawal += Number(item.amount);
    });

    let capital = Number(wallet.initialCapital || 0);

    return Object.keys(periods).sort().map(key => {

        const period = periods[key];

        capital += period.pnl
            + period.deposit
            - period.withdrawal;

        let label = key;

        if (currentTimeframe === 'monthly') {

            label = new Date(key + '-01T12:00:00')
                .toLocaleDateString('fr-FR', {
                    month: 'short',
                    year: 'numeric'
                });
        }

        return {
            key,
            label,
            pnl: period.pnl,
            deposit: period.deposit,
            withdrawal: period.withdrawal,
            capitalAfter: capital
        };
    });
}

function setTimeframe(timeframe) {

    currentTimeframe = timeframe;

    document.querySelectorAll('.tf-btn')
        .forEach(button => {

            button.className =
                'tf-btn px-3 py-1.5 rounded-md text-slate-400 hover:text-white transition';
        });

    const button = document.getElementById(
        `tf-${timeframe}`
    );

    if (button) {

        button.className =
            'tf-btn px-3 py-1.5 rounded-md bg-blue-600 text-white';
    }

    renderAll();
}

// ============================================================
// GRAPHIQUES
// ============================================================

function createLineChart(
    canvasId,
    labels,
    values,
    color,
    background,
    dashed = false
) {

    const canvas = document.getElementById(canvasId);

    if (!canvas || typeof Chart === 'undefined') return;

    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    chartInstances[canvasId] = new Chart(canvas, {

        type: 'line',

        data: {
            labels,

            datasets: [{
                data: values,
                borderColor: color,
                backgroundColor: background,
                borderWidth: 2,
                borderDash: dashed ? [5, 5] : [],
                pointRadius: 3,
                pointHoverRadius: 5,
                fill: true,
                tension: 0.25
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: { display: false },

                tooltip: {

                    backgroundColor: '#11151c',

                    callbacks: {
                        label: context =>
                            formatEUR(context.parsed.y)
                    }
                }
            },

            scales: {

                x: {

                    grid: {
                        color: 'rgba(31,38,51,0.4)'
                    },

                    ticks: {
                        color: '#64748b',
                        maxRotation: 0,
                        font: { size: 10 }
                    }
                },

                y: {

                    grid: {
                        color: 'rgba(31,38,51,0.4)'
                    },

                    ticks: {

                        color: '#64748b',

                        callback: value =>
                            value.toLocaleString('fr-FR') + ' €'
                    }
                }
            }
        }
    });
}

// ============================================================
// COMPOSANTS HTML
// ============================================================

function metric(label, value, subtitle = '', color = 'text-white') {

    return `
        <div class="bg-bg border border-border rounded-lg p-3.5">

            <div class="text-[11px] text-slate-400 mb-1">
                ${label}
            </div>

            <div class="text-lg font-bold mono ${color}">
                ${value}
            </div>

            ${subtitle ? `
                <div class="text-[11px] text-slate-500 mt-1">
                    ${subtitle}
                </div>
            ` : ''}

        </div>
    `;
}

function cardHeader(name, badge, color, extra = '') {

    return `
        <div class="flex items-center justify-between gap-2 border-b border-border pb-4">

            <div class="flex items-center gap-2">

                <span class="w-3 h-3 rounded-full"
                      style="background:${color}">
                </span>

                <h3 class="text-lg font-bold text-white">
                    ${name}
                </h3>

                <span class="text-[10px] mono px-2 py-1 rounded border border-border text-slate-400">
                    ${badge}
                </span>

            </div>

            <span class="text-[11px] mono text-slate-400">
                ${extra}
            </span>

        </div>
    `;
}

function renderGoal(current, target, color, note = '') {

    if (!Number.isFinite(current)) {

        return `
            <div class="bg-bg border border-border rounded-lg p-3.5 text-xs text-slate-400">
                Objectif :
                <strong class="text-white mono">
                    ${formatEUR(target)}
                </strong>

                <div class="mt-1">
                    Valorisation indisponible
                </div>
            </div>
        `;
    }

    const percentage = target > 0
        ? current / target * 100
        : 0;

    const progress = Math.max(
        0,
        Math.min(100, percentage)
    );

    const remaining = Math.max(0, target - current);

    return `
        <div class="bg-bg border border-border rounded-lg p-3.5 space-y-2">

            <div class="flex justify-between items-center text-xs">

                <span class="text-slate-400">
                    Objectif :
                    <strong class="text-white mono">
                        ${formatEUR(target)}
                    </strong>
                </span>

                <strong class="mono" style="color:${color}">
                    ${percentage.toFixed(2)}%
                </strong>

            </div>

            <div class="w-full h-2 bg-surface rounded-full overflow-hidden">

                <div class="h-full rounded-full transition-all"
                     style="width:${progress}%; background:${color}">
                </div>

            </div>

            <div class="flex justify-between gap-2 text-[10px] text-slate-500">

                <span>${note}</span>

                <span class="mono">
                    ${remaining > 0
                        ? `Reste ${formatEUR(remaining)}`
                        : 'Objectif atteint'}
                </span>

            </div>

        </div>
    `;
}

function renderHistory(periods) {

    if (!periods.length) {

        return `
            <div class="text-center text-xs text-slate-500 py-4">
                Aucune donnée
            </div>
        `;
    }

    return [...periods].reverse().map(period => `

        <div class="bg-bg border border-border rounded-lg p-2.5 text-xs mono">

            <div class="flex justify-between gap-2">

                <span class="text-slate-400">
                    ${period.label}
                </span>

                <strong class="${pnlColor(period.pnl)}">
                    ${formatSignedEUR(period.pnl)}
                </strong>

            </div>

            <div class="flex justify-between items-center mt-1 gap-2">

                <div class="flex flex-wrap gap-1">

                    ${period.deposit > 0 ? `
                        <span class="text-blue-400 text-[10px]">
                            +${formatEUR(period.deposit)} dép.
                        </span>
                    ` : ''}

                    ${period.withdrawal > 0 ? `
                        <span class="text-orange-400 text-[10px]">
                            -${formatEUR(period.withdrawal)} ret.
                        </span>
                    ` : ''}

                </div>

                <span class="text-slate-300 text-[11px]">
                    ${formatEUR(period.capitalAfter)}
                </span>

            </div>

        </div>

    `).join('');
}

// ============================================================
// POSITIONS RÉELLES ETH / SOL / HYPE
// ============================================================

function renderHoldings(wallet) {

    if (!wallet.holdings) return '';

    const status = portfolioMarket.status;

    const labels = {
        live: 'COURS ACTUALISÉS',
        stale: 'Derniers cours connus',
        error: 'Cours indisponibles',
        loading: 'Récupération des cours...'
    };

    const timestamp = portfolioMarket.updatedAt
        ? new Date(portfolioMarket.updatedAt)
            .toLocaleString('fr-FR', {
                timeZone: 'Europe/Paris'
            })
        : '';

    return `
        <div class="bg-bg border border-purple-500/20 rounded-lg p-4 space-y-4">

            <div class="flex flex-wrap justify-between items-center gap-2">

                <span class="text-xs font-semibold text-purple-300">
                    PORTEFEUILLE RÉEL
                </span>

                <span class="text-[10px] ${status === 'live'
                    ? 'text-emerald-400'
                    : 'text-amber-400'}">

                    ${labels[status]}

                </span>

            </div>

            ${Object.entries(wallet.holdings).map(([symbol, quantity]) => {

                const asset = DCA_ASSETS[symbol];
                const price = portfolioMarket.prices?.[symbol];
                const value = quantity * price;

                return `
                    <div class="border-b border-border pb-3">

                        <div class="flex justify-between items-center gap-2">

                            <div class="flex items-center gap-2">

                                <span class="w-2.5 h-2.5 rounded-full"
                                      style="background:${asset.color}">
                                </span>

                                <span class="text-white text-sm font-semibold">
                                    ${asset.name}
                                </span>

                            </div>

                            <strong class="text-white mono">
                                ${formatEUR(value)}
                            </strong>

                        </div>

                        <div class="flex justify-between text-xs text-slate-400 mt-2">

                            <span class="mono">
                                ${quantity.toLocaleString('fr-FR', {
                                    maximumFractionDigits: 8
                                })} ${symbol}
                            </span>

                            <span class="mono">
                                ${formatEUR(price)} / unité
                            </span>

                        </div>

                    </div>
                `;

            }).join('')}

            <div class="flex justify-between items-center gap-2">

                <span class="text-xs text-slate-400">
                    Valeur totale
                </span>

                <strong class="text-xl text-white mono">
                    ${formatEUR(getHoldingsValue(wallet))}
                </strong>

            </div>

            <div class="text-[10px] text-slate-500">

                ${timestamp
                    ? 'CoinGecko • ' + timestamp
                    : 'En attente des cours CoinGecko'}

            </div>

            <div class="text-[10px] text-slate-500">
                Valorisation hors réserve et frais de vente.
            </div>

        </div>
    `;
}

// ============================================================
// PORTEFEUILLES GLOBAUX
// ============================================================

function renderGlobalIndividualWallets() {

    const container = document.getElementById(
        'global-wallets-container'
    );

    if (!container) return;

    let teamTotal = 0;

    container.innerHTML = Object.keys(WALLETS_CONFIG)
        .map(name => {

            const theme = GLOBAL_GOALS_CONFIG[name];

            const trading = getWalletTotals(
                WALLETS_CONFIG[name]
            );

            const dca = getWalletTotals(
                DCA_WALLETS_CONFIG[name]
            );

            const total = trading.current + dca.current;

            const invested = trading.invested + dca.invested;

            const pnl = trading.pnl + dca.pnl;

            const withdrawals =
                trading.withdrawals + dca.withdrawals;

            const roi = invested > 0
                ? pnl / invested * 100
                : 0;

            teamTotal += total;

            const stale =
                DCA_WALLETS_CONFIG[name]?.holdings &&
                portfolioMarket.status === 'stale';

            return `
                <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                    ${cardHeader(
                        name,
                        'TOTAL CUMULÉ',
                        theme.accentHex,
                        '2 WALLETS'
                    )}

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Capital total',
                            formatEUR(total),
                            'Déposé : ' + formatEUR(invested)
                                + (stale ? ' • Derniers cours connus' : '')
                        )}

                        ${metric(
                            'Bénéfice / Perte',
                            formatSignedEUR(pnl),
                            formatROI(roi),
                            pnlColor(pnl)
                        )}

                    </div>

                    ${withdrawals > 0 ? `
                        <div class="text-xs text-orange-400">
                            Retraits : ${formatEUR(withdrawals)}
                        </div>
                    ` : ''}

                    <div class="bg-bg border border-border rounded-lg p-3 flex justify-between text-xs">

                        <div>

                            <span class="text-slate-400">
                                Trading
                            </span>

                            <div class="mono font-bold text-white mt-1">
                                ${formatEUR(trading.current)}
                            </div>

                        </div>

                        <div class="text-right">

                            <span class="text-slate-400">
                                DCA
                            </span>

                            <div class="mono font-bold text-purple-300 mt-1">
                                ${formatEUR(dca.current)}
                            </div>

                            ${stale ? `
                                <span class="text-[10px] text-amber-400">
                                    Cours anciens
                                </span>
                            ` : ''}

                        </div>

                    </div>

                    ${renderGoal(
                        total,
                        theme.targetCapital,
                        theme.accentHex,
                        theme.targetNote
                    )}

                </section>
            `;

        }).join('');

    const header = document.getElementById(
        'header-team-total'
    );

    if (header) {

        header.innerHTML = `
            <span class="text-slate-400">
                Cumul Équipe :
            </span>

            <strong class="text-white">
                ${formatEUR(teamTotal)}
            </strong>

            ${portfolioMarket.status === 'stale' ? `
                <span class="text-[10px] text-amber-400">
                    Derniers cours connus
                </span>
            ` : ''}
        `;
    }
}

// ============================================================
// WALLETS TRADING
// ============================================================

function renderTradingWallets() {

    const container = document.getElementById(
        'wallets-container'
    );

    if (!container) return;

    container.innerHTML = Object.entries(WALLETS_CONFIG)
        .map(([name, wallet]) => {

            const stats = getWalletTotals(wallet);

            const periods = aggregateWalletPeriods(wallet);

            const latest = periods[periods.length - 1];

            return `
                <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                    ${cardHeader(
                        name,
                        'TRADER',
                        wallet.accentHex,
                        'WR ' + stats.winRate.toFixed(0) + '%'
                    )}

                    ${renderGoal(
                        stats.current,
                        wallet.targetCapital,
                        wallet.accentHex,
                        wallet.targetNote || ''
                    )}

                    <div class="bg-bg border border-border rounded-lg p-3 text-xs text-slate-300">
                        Prochain dépôt :
                        ${wallet.nextDeposit || 'Non prévu'}
                    </div>

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Capital Wallet',
                            formatEUR(stats.current),
                            'Déposé : ' + formatEUR(stats.invested)
                        )}

                        ${metric(
                            'Bénéfice / Perte',
                            formatSignedEUR(stats.pnl),
                            formatROI(stats.roi),
                            pnlColor(stats.pnl)
                        )}

                    </div>

                    ${stats.withdrawals > 0 ? `
                        <div class="text-xs text-orange-400">
                            Retiré : ${formatEUR(stats.withdrawals)}
                        </div>
                    ` : ''}

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Meilleure journée',
                            formatSignedEUR(stats.bestDay),
                            '',
                            'text-emerald-400'
                        )}

                        ${metric(
                            'Max Drawdown',
                            '-' + formatEUR(stats.maxDrawdown),
                            '',
                            'text-red-400'
                        )}

                    </div>

                    ${metric(
                        'Dernière période',
                        formatSignedEUR(latest?.pnl || 0),
                        latest?.label || 'Aucune donnée',
                        pnlColor(latest?.pnl || 0)
                    )}

                    <div>

                        <div class="flex justify-between text-[11px] text-slate-400 mb-2">

                            <span>Évolution du capital</span>

                            <span class="mono uppercase">
                                ${currentTimeframe}
                            </span>

                        </div>

                        <div class="h-48 bg-bg border border-border rounded-lg p-3">
                            <canvas id="chart-${name}"></canvas>
                        </div>

                    </div>

                    <div>

                        <div class="flex justify-between text-xs text-slate-400 mb-2">

                            <span>Historique ${currentTimeframe}</span>

                            <span>${periods.length} entrées</span>

                        </div>

                        <div class="space-y-2 max-h-56 overflow-y-auto">
                            ${renderHistory(periods)}
                        </div>

                    </div>

                </section>
            `;

        }).join('');

    Object.entries(WALLETS_CONFIG).forEach(([name, wallet]) => {

        const periods = aggregateWalletPeriods(wallet);

        createLineChart(
            `chart-${name}`,
            ['Départ', ...periods.map(p => p.label)],
            [
                wallet.initialCapital,
                ...periods.map(p => p.capitalAfter)
            ],
            wallet.accentHex,
            wallet.accentBg
        );
    });
}

// ============================================================
// PORTEFEUILLES DCA RÉELS
// ============================================================

function renderDCAWallets() {

    const container = document.getElementById(
        'dca-container'
    );

    if (!container) return;

    container.innerHTML = Object.entries(DCA_WALLETS_CONFIG)
        .map(([name, wallet]) => {

            const stats = getWalletTotals(wallet);

            const periods = aggregateWalletPeriods(wallet);

            const latest = periods[periods.length - 1];

            const pending = wallet.status === 'EN ATTENTE';

            const plan = DCA_PURCHASE_PLANS[name];

            const stale = wallet.holdings
                && portfolioMarket.status === 'stale';

            return `
                <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                    ${cardHeader(
                        name,
                        'PROJET DCA',
                        wallet.accentHex,
                        wallet.status
                    )}

                    ${renderGoal(
                        stats.current,
                        wallet.targetCapital,
                        wallet.accentHex,
                        wallet.targetNote
                    )}

                    <div class="bg-bg border border-border rounded-lg p-3 text-xs text-slate-300">
                        ${wallet.nextDeposit || 'Aucun dépôt prévu'}
                    </div>

                    ${pending ? `
                        <div class="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-400">
                            ${wallet.statusText || 'En attente'}
                        </div>
                    ` : ''}

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Capital DCA réel',
                            formatEUR(stats.current),
                            'Déposé : ' + formatEUR(stats.invested)
                                + (stale ? ' • Cours anciens' : '')
                        )}

                        ${metric(
                            'Bénéfice DCA',
                            formatSignedEUR(stats.pnl),
                            formatROI(stats.roi),
                            pnlColor(stats.pnl)
                        )}

                    </div>

                    ${wallet.holdings
                        ? renderHoldings(wallet)
                        : metric(
                            'Dernière période',
                            formatSignedEUR(latest?.pnl || 0),
                            latest?.label || 'Aucune donnée',
                            pnlColor(latest?.pnl || 0)
                        )
                    }

                    <div class="text-xs text-slate-400">
                        ${wallet.holdings
                            ? 'Évolution des versements DCA (hors marché)'
                            : 'Évolution du capital DCA'}
                    </div>

                    <div class="h-44 bg-bg border border-border rounded-lg p-3">
                        <canvas id="dca-chart-${name}"></canvas>
                    </div>

                    <div>

                        <div class="text-xs text-slate-400 mb-2">
                            ${wallet.holdings
                                ? 'Historique des versements'
                                : 'Historique DCA'}
                        </div>

                        <div class="space-y-2 max-h-48 overflow-y-auto">

                            ${wallet.holdings
                                ? [...wallet.deposits].reverse().map(deposit => `

                                    <div class="bg-bg border border-border rounded-lg p-3 flex justify-between text-xs mono">

                                        <span class="text-slate-400">
                                            ${formatDate(deposit.date)}
                                        </span>

                                        <span class="text-blue-400">
                                            +${formatEUR(deposit.amount)}
                                        </span>

                                    </div>

                                `).join('')
                                : renderHistory(periods)
                            }

                        </div>

                    </div>

                    ${name === 'Lucas' ? `

                        <div class="bg-bg border border-border rounded-lg p-3 space-y-3">

                            <div class="text-xs text-purple-300 font-semibold">
                                Simulation composée Lucas
                            </div>

                            <div class="text-[11px] text-slate-400">
                                Hypothèse de +${wallet.monthlyRate * 100}% par mois.
                                Rendement non garanti.
                            </div>

                            <div class="h-40">
                                <canvas id="lucas-forecast"></canvas>
                            </div>

                        </div>

                    ` : plan ? `

                        <div class="bg-bg border border-purple-500/20 rounded-lg p-3 space-y-2">

                            <div class="text-xs text-purple-300 font-semibold">
                                Budget DCA prévisionnel
                            </div>

                            <div class="text-xl font-bold text-white mono">
                                ${formatEUR(plan.budget)}
                            </div>

                            <div class="flex justify-between text-[11px]">

                                <span class="text-blue-400">
                                    DCA programmé
                                </span>

                                <span class="text-white mono">
                                    ${formatEUR(plan.scheduledBudget)}
                                </span>

                            </div>

                            <div class="flex justify-between text-[11px]">

                                <span class="text-amber-400">
                                    Réserve disponible
                                </span>

                                <span class="text-white mono">
                                    ${formatEUR(plan.cashReserve)}
                                </span>

                            </div>

                            <div class="text-[10px] text-slate-500">
                                Le capital réel correspond à la valorisation des cryptomonnaies détenues.
                            </div>

                        </div>

                    ` : ''}

                </section>
            `;

        }).join('');

    Object.entries(DCA_WALLETS_CONFIG).forEach(([name, wallet]) => {

        const periods = aggregateWalletPeriods(wallet);

        createLineChart(
            `dca-chart-${name}`,
            ['Départ', ...periods.map(p => p.label)],
            [
                wallet.initialCapital,
                ...periods.map(p => p.capitalAfter)
            ],
            wallet.accentHex,
            wallet.accentBg
        );
    });

    const lucas = DCA_WALLETS_CONFIG.Lucas;

    if (lucas) {

        let capital = getWalletTotals(lucas).current;

        const labels = ['Départ'];
        const values = [capital];

        for (let month = 1; month <= lucas.forecastMonths; month++) {

            capital = (
                capital + lucas.biweeklyDeposit * 2
            ) * (1 + lucas.monthlyRate);

            labels.push('Mois +' + month);
            values.push(capital);
        }

        createLineChart(
            'lucas-forecast',
            labels,
            values,
            '#a855f7',
            'rgba(168,85,247,0.1)',
            true
        );
    }
}

// ============================================================
// CALENDRIER DCA
// ============================================================

function renderDCACalendar(plan, theme) {

    let cumulative = 0;

    return plan.schedule.map(step => {

        cumulative += step.amount;

        const progress =
            cumulative / plan.scheduledBudget * 100;

        return `
            <div class="border border-border rounded-lg p-3 space-y-2">

                <div class="flex justify-between items-center">

                    <span class="text-xs text-slate-400 mono">
                        ${formatDate(step.date)}
                    </span>

                    <strong class="text-sm mono text-white">
                        +${formatEUR(step.amount)}
                    </strong>

                </div>

                ${step.executed ? `
                    <div class="text-[10px] text-emerald-400">
                        Achat effectué${step.time
                            ? ' à ' + step.time.replace(':', 'h')
                            : ''}
                    </div>
                ` : ''}

                <div class="grid grid-cols-3 gap-1 text-[10px] mono">

                    ${Object.entries(plan.allocation)
                        .map(([symbol, percentage]) => `

                            <span class="${DCA_ASSETS[symbol].textColor}">
                                ${symbol}
                                ${formatEUR(
                                    step.amounts?.[symbol]
                                    ?? step.amount * percentage / 100
                                )}
                            </span>

                        `).join('')}

                </div>

                <div class="flex justify-between text-[10px] text-slate-500">

                    <span>Cumul DCA prévu</span>

                    <span class="mono">
                        ${formatEUR(cumulative)}
                    </span>

                </div>

                <div class="h-1.5 bg-surface rounded-full overflow-hidden">

                    <div class="h-full rounded-full"
                         style="width:${progress}%; background:${theme.accentHex}">
                    </div>

                </div>

            </div>
        `;

    }).join('');
}

// ============================================================
// FUTURE PREVIEW - INTERFACE
// ============================================================

function renderPreviewControls(name, plan, settings) {

    const inputClass =
        'w-full mt-2 bg-surface border border-border rounded-lg p-2 text-white mono';

    return `
        <div class="bg-bg border border-purple-500/30 rounded-lg p-4 space-y-4">

            <div class="flex justify-between items-start gap-2">

                <div>

                    <div class="text-sm font-bold text-purple-300">
                        FUTURE PREVIEW
                    </div>

                    <div class="text-[11px] text-slate-500 mt-1">
                        Janvier / Février 2027
                    </div>

                </div>

                <span class="text-[10px] mono text-purple-300">
                    SIMULATION
                </span>

            </div>

            <label class="block text-xs text-slate-400">

                Horizon

                <select id="sim-date-${name}"
                        onchange="updatePurchasePreview('${name}')"
                        class="${inputClass}">

                    <option value="2027-01-31"
                        ${settings.date === '2027-01-31' ? 'selected' : ''}>
                        Fin janvier 2027
                    </option>

                    <option value="2027-02-28"
                        ${settings.date === '2027-02-28' ? 'selected' : ''}>
                        Fin février 2027
                    </option>

                </select>

            </label>

            <div class="space-y-2">

                <div class="text-xs text-slate-400">
                    Scénarios de marché
                </div>

                <div class="grid grid-cols-3 gap-2">

                    ${[-30, 0, 30, 50, 75, 100].map(percentage => `

                        <button onclick="applyMarketScenario('${name}', ${percentage})"

                                class="border border-border rounded-lg px-2 py-2 text-xs mono
                                ${percentage < 0
                                    ? 'bg-red-500/10 text-red-400'
                                    : percentage > 0
                                        ? 'bg-emerald-500/10 text-emerald-400'
                                        : 'bg-surface text-slate-300'}">

                            ${percentage > 0 ? '+' : ''}${percentage}%

                        </button>

                    `).join('')}

                </div>

            </div>

            <div class="grid grid-cols-3 gap-2">

                ${[
                    ['eth', 'ETH', settings.ethGrowth],
                    ['sol', 'SOL', settings.solGrowth],
                    ['hype', 'HYPE', settings.hypeGrowth]
                ].map(([key, symbol, value]) => `

                    <label class="text-[11px] ${DCA_ASSETS[symbol].textColor}">

                        ${symbol} (%)

                        <input id="sim-${key}-${name}"
                               type="number"
                               min="-100"
                               step="any"
                               value="${value}"
                               oninput="updatePurchasePreview('${name}')"
                               class="${inputClass}">

                    </label>

                `).join('')}

            </div>

            <div class="bg-surface border border-border rounded-lg p-3 space-y-3">

                <label class="block text-xs text-slate-400">

                    Prix moyen d'achat ETH ($)

                    <input id="sim-entry-${name}"
                           type="number"
                           min="1"
                           step="any"
                           value="${settings.ethEntry}"
                           oninput="updatePurchasePreview('${name}')"
                           class="${inputClass}">

                </label>

                <div class="flex justify-between items-center">

                    <span class="text-xs text-slate-400">
                        Prix futur ETH simulé
                    </span>

                    <strong id="sim-eth-target-${name}"
                            class="text-blue-300 mono">
                        --
                    </strong>

                </div>

                <button onclick="applyEthTarget('${name}', 2200)"

                        class="w-full text-xs text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-lg p-2">

                    Simuler ETH à 2 200 $

                </button>

            </div>

            <div class="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3.5 space-y-3">

                <div class="text-xs font-semibold text-amber-400">
                    UTILISATION DES LIQUIDITÉS
                </div>

                <div class="flex justify-between items-center">

                    <span class="text-[11px] text-slate-400">
                        Montant utilisé
                    </span>

                    <strong id="sim-cash-used-${name}"
                            class="text-white mono">

                        ${formatEUR(settings.reserveUsed)}

                    </strong>

                </div>

                <input id="sim-reserve-${name}"
                       type="range"
                       min="0"
                       max="${plan.cashReserve}"
                       step="500"
                       value="${settings.reserveUsed}"
                       oninput="updatePurchasePreview('${name}')"
                       class="w-full accent-amber-500">

                <div class="flex justify-between text-[10px] text-slate-500">

                    <span>0 €</span>

                    <span>${formatEUR(plan.cashReserve)}</span>

                </div>

                <div class="grid grid-cols-2 gap-2">

                    <button onclick="setReserveUsage('${name}', 0)"

                            class="bg-bg border border-border rounded-lg p-2 text-[11px] text-slate-300">

                        Garder le cash

                    </button>

                    <button onclick="setReserveUsage('${name}', ${plan.cashReserve})"

                            class="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 text-[11px] text-amber-400">

                        Simuler toute la réserve

                    </button>

                </div>

                <div class="text-[10px] text-slate-500">
                    La réserve simulée suit l'allocation 60 / 30 / 10.
                </div>

            </div>

            <div id="sim-result-${name}" class="space-y-3"></div>

            <div class="h-48 bg-surface rounded-lg p-2">
                <canvas id="sim-chart-${name}"></canvas>
            </div>

            <div class="text-[10px] text-slate-500 leading-relaxed">

                Simulation hypothétique, hors frais et à taux de change
                EUR/USD constant.

                Les dépôts prévus avant l'horizon choisi sont
                supposés réalisés et investis.

                La réserve de ${formatEUR(plan.cashReserve)}
                est supposée disponible.

                Les performances saisies représentent la variation
                depuis le prix moyen d'achat de chaque actif.
                Aucun rendement n'est garanti.

            </div>

        </div>
    `;
}

// ============================================================
// PLANS D'ACHAT DCA
// ============================================================

function renderDCAPurchasePlans() {

    const container = document.getElementById(
        'dca-purchase-container'
    );

    if (!container) return;

    container.innerHTML = Object.entries(DCA_PURCHASE_PLANS)
        .map(([name, plan]) => {

            const theme = GLOBAL_GOALS_CONFIG[name];

            const header = cardHeader(
                name,
                'PLAN DCA',
                theme.accentHex
            );

            if (!plan) {

                return `
                    <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                        ${header}

                        <div class="bg-bg border border-border rounded-lg p-8 text-center">

                            <div class="text-slate-300 font-semibold">
                                Plan à définir
                            </div>

                            <div class="text-xs text-slate-500 mt-2">
                                Aucun calendrier pour le moment.
                            </div>

                        </div>

                    </section>
                `;
            }

            const settings = previewSettings[name] || {
                ...plan.preview
            };

            previewSettings[name] = settings;

            const scheduledPercent =
                plan.scheduledBudget / plan.budget * 100;

            const reservePercent =
                plan.cashReserve / plan.budget * 100;

            const executed = executedPurchaseTotal(plan);

            const remaining = plan.scheduledBudget - executed;

            return `
                <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                    ${header}

                    <div class="bg-bg border border-border rounded-lg p-4 space-y-3">

                        <div class="text-xs text-slate-400">
                            Budget total prévu
                        </div>

                        <div class="text-3xl font-bold mono text-white">
                            ${formatEUR(plan.budget)}
                        </div>

                        <div class="flex h-3 rounded-full overflow-hidden">

                            <div class="bg-blue-500"
                                 style="width:${scheduledPercent}%">
                            </div>

                            <div class="bg-amber-500"
                                 style="width:${reservePercent}%">
                            </div>

                        </div>

                        <div class="flex justify-between text-[10px]">

                            <span class="text-blue-400">
                                ${scheduledPercent}% programmé
                            </span>

                            <span class="text-amber-400">
                                ${reservePercent}% liquidités
                            </span>

                        </div>

                        <div class="text-[11px] text-slate-500">
                            Décembre 2026 — Février 2027
                        </div>

                    </div>

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'DCA programmé',
                            formatEUR(plan.scheduledBudget),
                            plan.schedule.length + ' achats / versements',
                            'text-blue-400'
                        )}

                        ${metric(
                            'Liquidités prévues',
                            formatEUR(plan.cashReserve),
                            'Réserve disponible',
                            'text-amber-400'
                        )}

                    </div>

                    <div class="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3.5 space-y-2">

                        <div class="text-xs font-semibold text-amber-400">
                            RÉSERVE STRATÉGIQUE
                        </div>

                        <div class="text-2xl font-bold mono text-white">
                            ${formatEUR(plan.cashReserve)}
                        </div>

                        <div class="text-[11px] text-slate-400">
                            ${plan.reserveNote}
                        </div>

                        <div class="text-[10px] text-slate-500">
                            Réserve distincte des
                            ${formatEUR(plan.scheduledBudget)}
                            d'achats programmés.
                        </div>

                    </div>

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Achats effectués',
                            formatEUR(executed),
                            plan.schedule.filter(step => step.executed).length
                                + ' achats réalisés',
                            'text-emerald-400'
                        )}

                        ${metric(
                            'DCA restant prévu',
                            formatEUR(remaining)
                        )}

                    </div>

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Anciens seuils de surveillance
                        </div>

                        ${Object.entries(plan.thresholds)
                            .map(([symbol, threshold]) => `

                                <div class="flex items-center justify-between gap-2 text-xs">

                                    <div>

                                        <div class="text-white font-semibold">
                                            ${symbol} &lt; ${formatUSD(threshold)}
                                        </div>

                                        <div id="purchase-price-${name}-${symbol}"
                                             class="text-slate-400 mono mt-1">
                                            Chargement...
                                        </div>

                                    </div>

                                    <span id="purchase-status-${name}-${symbol}"
                                          class="text-[10px] text-slate-400">
                                        En attente
                                    </span>

                                </div>

                            `).join('')}

                        <div id="purchase-overall-${name}"
                             class="border-t border-border pt-3 text-xs text-slate-400">
                            Vérification des cours...
                        </div>

                        <div class="text-[10px] text-slate-500">
                            Premier achat déjà effectué.
                            Seuils conservés à titre indicatif.
                        </div>

                    </div>

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Allocation des prochains achats
                        </div>

                        <div class="flex h-2 rounded-full overflow-hidden">

                            ${Object.entries(plan.allocation)
                                .map(([symbol, percentage]) => `

                                    <div style="width:${percentage}%; background:${DCA_ASSETS[symbol].color}">
                                    </div>

                                `).join('')}

                        </div>

                        ${Object.entries(plan.allocation)
                            .map(([symbol, percentage]) => `

                                <div class="flex justify-between items-center gap-2 text-xs">

                                    <div class="flex items-center gap-2">

                                        <span class="w-2 h-2 rounded-full"
                                              style="background:${DCA_ASSETS[symbol].color}">
                                        </span>

                                        <span class="text-slate-300">
                                            ${DCA_ASSETS[symbol].name}
                                        </span>

                                    </div>

                                    <div class="text-right">

                                        <div class="text-white mono font-bold">
                                            ${formatEUR(remaining * percentage / 100)}
                                        </div>

                                        <div class="text-[10px] text-slate-400">
                                            ${percentage}%
                                        </div>

                                    </div>

                                </div>

                            `).join('')}

                    </div>

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Calendrier des dépôts
                        </div>

                        ${renderDCACalendar(plan, theme)}

                        <div class="border-t border-border pt-3 space-y-2 text-xs">

                            <div class="flex justify-between">

                                <span class="text-slate-400">
                                    Total programmé
                                </span>

                                <strong class="text-white mono">
                                    ${formatEUR(plan.scheduledBudget)}
                                </strong>

                            </div>

                            <div class="flex justify-between">

                                <span class="text-amber-400">
                                    Réserve prévue
                                </span>

                                <strong class="text-amber-400 mono">
                                    ${formatEUR(plan.cashReserve)}
                                </strong>

                            </div>

                            <div class="flex justify-between border-t border-border pt-2">

                                <span class="text-white font-semibold">
                                    Budget global
                                </span>

                                <strong class="text-white mono">
                                    ${formatEUR(plan.budget)}
                                </strong>

                            </div>

                        </div>

                    </div>

                    ${renderPreviewControls(name, plan, settings)}

                </section>
            `;

        }).join('');

    updateDCAPurchaseStatuses();

    Object.keys(DCA_PURCHASE_PLANS).forEach(name => {

        if (DCA_PURCHASE_PLANS[name]) {
            updatePurchasePreview(name);
        }
    });
}

// ============================================================
// VÉRIFICATION DES CONDITIONS DE PRIX
// ============================================================

function updateDCAPurchaseStatuses() {

    Object.entries(DCA_PURCHASE_PLANS)
        .forEach(([name, plan]) => {

            if (!plan) return;

            const states = [];

            Object.entries(plan.thresholds)
                .forEach(([symbol, threshold]) => {

                    const quote = purchaseMarketPrices[symbol];

                    const valid = quote &&
                        Date.now() - quote.updatedAt < 60000;

                    const reached = valid
                        ? quote.price < threshold
                        : null;

                    states.push(reached);

                    const priceEl = document.getElementById(
                        `purchase-price-${name}-${symbol}`
                    );

                    const statusEl = document.getElementById(
                        `purchase-status-${name}-${symbol}`
                    );

                    if (priceEl) {

                        priceEl.textContent = valid
                            ? formatUSD(quote.price)
                            : 'Cours indisponible';
                    }

                    if (statusEl) {

                        statusEl.textContent =
                            reached === null
                                ? 'Indisponible'
                                : reached
                                    ? 'Seuil atteint'
                                    : 'Non atteint';

                        statusEl.className =
                            'text-[10px] mono ' +
                            (
                                reached === null
                                    ? 'text-slate-400'
                                    : reached
                                        ? 'text-emerald-400'
                                        : 'text-amber-400'
                            );
                    }
                });

            const overall = document.getElementById(
                `purchase-overall-${name}`
            );

            if (!overall) return;

            const unknown =
                states.some(state => state === null);

            const allReached =
                states.every(state => state === true);

            if (unknown) {

                overall.textContent =
                    'Conditions non vérifiables';

                overall.className =
                    'border-t border-border pt-3 text-xs text-slate-400';

            } else if (allReached) {

                overall.textContent =
                    'Anciens seuils atteints — suivi indicatif';

                overall.className =
                    'border-t border-border pt-3 text-xs text-emerald-400';

            } else {

                overall.textContent =
                    'Conditions de prix non réunies';

                overall.className =
                    'border-t border-border pt-3 text-xs text-slate-400';
            }
        });
}

// ============================================================
// SCÉNARIOS RAPIDES
// ============================================================

function applyMarketScenario(name, percentage) {

    ['eth', 'sol', 'hype'].forEach(symbol => {

        const input = document.getElementById(
            `sim-${symbol}-${name}`
        );

        if (input) {
            input.value = percentage;
        }
    });

    updatePurchasePreview(name);
}

function applyEthTarget(name, target) {

    const entryInput = document.getElementById(
        `sim-entry-${name}`
    );

    const growthInput = document.getElementById(
        `sim-eth-${name}`
    );

    if (!entryInput || !growthInput) return;

    const entry = Number(entryInput.value);

    if (!Number.isFinite(entry) || entry <= 0) {

        updatePurchasePreview(name);
        return;
    }

    growthInput.value = (target / entry - 1) * 100;

    updatePurchasePreview(name);
}

function setReserveUsage(name, amount) {

    const plan = DCA_PURCHASE_PLANS[name];

    const input = document.getElementById(
        `sim-reserve-${name}`
    );

    if (!plan || !input) return;

    input.value = Math.max(
        0,
        Math.min(plan.cashReserve, amount)
    );

    updatePurchasePreview(name);
}

// ============================================================
// SIMULATION FUTURE ETH / SOL / HYPE
// ============================================================

function updatePurchasePreview(name) {

    const plan = DCA_PURCHASE_PLANS[name];

    const result = document.getElementById(
        `sim-result-${name}`
    );

    if (!plan || !result) return;

    const date = document.getElementById(
        `sim-date-${name}`
    ).value;

    function readNumber(id) {

        const input = document.getElementById(id);

        if (!input || input.value.trim() === '') {
            return NaN;
        }

        return Number(input.value);
    }

    const ethEntry = readNumber(`sim-entry-${name}`);
    const ethGrowth = readNumber(`sim-eth-${name}`);
    const solGrowth = readNumber(`sim-sol-${name}`);
    const hypeGrowth = readNumber(`sim-hype-${name}`);
    const reserveUsed = readNumber(`sim-reserve-${name}`);

    const inputs = [
        ethEntry,
        ethGrowth,
        solGrowth,
        hypeGrowth,
        reserveUsed
    ];

    if (
        !inputs.every(Number.isFinite)
        || ethEntry <= 0
        || ethGrowth < -100
        || solGrowth < -100
        || hypeGrowth < -100
        || reserveUsed < 0
        || reserveUsed > plan.cashReserve
    ) {

        result.innerHTML = `
            <div class="text-xs text-red-400">
                Vérifie les prix, performances et liquidités saisis.
            </div>
        `;

        const target = document.getElementById(
            `sim-eth-target-${name}`
        );

        if (target) target.textContent = '--';

        const chart = chartInstances[`sim-chart-${name}`];

        if (chart) {

            chart.destroy();

            delete chartInstances[`sim-chart-${name}`];
        }

        return;
    }

    previewSettings[name] = {
        date,
        ethEntry,
        ethGrowth,
        solGrowth,
        hypeGrowth,
        reserveUsed
    };

    const scheduledSteps = plan.schedule.filter(
        step => step.date <= date
    );

    const scheduledInvested = scheduledSteps.reduce(
        (sum, step) => sum + step.amount,
        0
    );

    const invested = scheduledInvested + reserveUsed;

    const remainingCash = plan.cashReserve - reserveUsed;

    const futureDeposits =
        plan.scheduledBudget - scheduledInvested;

    const availableCapital =
        scheduledInvested + plan.cashReserve;

    const growthRates = {
        ETH: ethGrowth,
        SOL: solGrowth,
        HYPE: hypeGrowth
    };

    const assetResults = Object.entries(plan.allocation)
        .map(([symbol, percentage]) => {

            const amount = scheduledSteps.reduce(
                (sum, step) =>
                    sum + (
                        step.amounts?.[symbol]
                        ?? step.amount * percentage / 100
                    ),
                0
            ) + reserveUsed * percentage / 100;

            const growth = growthRates[symbol];

            const value = amount * (1 + growth / 100);

            return {
                symbol,
                amount,
                growth,
                value,
                profit: value - amount
            };
        });

    const cryptoValue = assetResults.reduce(
        (sum, asset) => sum + asset.value,
        0
    );

    const totalValue = cryptoValue + remainingCash;

    const profit = cryptoValue - invested;

    const cryptoROI = invested > 0
        ? profit / invested * 100
        : 0;

    const globalROI = availableCapital > 0
        ? profit / availableCapital * 100
        : 0;

    const ethTarget = ethEntry * (1 + ethGrowth / 100);

    const targetEl = document.getElementById(
        `sim-eth-target-${name}`
    );

    if (targetEl) {
        targetEl.textContent = formatUSD(ethTarget);
    }

    const cashUsedEl = document.getElementById(
        `sim-cash-used-${name}`
    );

    if (cashUsedEl) {
        cashUsedEl.textContent = formatEUR(reserveUsed);
    }

    result.innerHTML = `

        <div class="border-t border-border pt-4 space-y-2">

            <div class="text-[11px] text-slate-400">
                Valeur future totale simulée
            </div>

            <div class="text-3xl font-bold mono ${pnlColor(profit)}">
                ${formatEUR(totalValue)}
            </div>

            <div class="text-sm mono ${pnlColor(profit)}">

                ${formatSignedEUR(profit)}

                (${globalROI >= 0 ? '+' : ''}${globalROI.toFixed(2)}%)

            </div>

            <div class="text-[10px] text-slate-500">
                Cryptomonnaies + liquidités restantes
            </div>

        </div>

        <div class="grid grid-cols-2 gap-2">

            ${metric(
                'DCA réalisé (sim.)',
                formatEUR(scheduledInvested)
            )}

            ${metric(
                'Réserve investie (sim.)',
                formatEUR(reserveUsed),
                '',
                'text-amber-400'
            )}

            ${metric(
                'Capital total investi',
                formatEUR(invested)
            )}

            ${metric(
                'Liquidités restantes',
                formatEUR(remainingCash),
                '',
                'text-amber-400'
            )}

            ${metric(
                'Valeur des cryptos',
                formatEUR(cryptoValue),
                '',
                'text-purple-300'
            )}

            ${metric(
                'Bénéfice estimé',
                formatSignedEUR(profit),
                'ROI crypto : ' + cryptoROI.toFixed(2) + '%',
                pnlColor(profit)
            )}

        </div>

        ${futureDeposits > 0 ? `

            <div class="bg-surface border border-border rounded-lg p-3 text-[11px] text-slate-400">

                Dépôts programmés après cette date :

                <strong class="text-white mono">
                    ${formatEUR(futureDeposits)}
                </strong>

                <div class="text-[10px] mt-1">
                    Non inclus dans la valeur future affichée.
                </div>

            </div>

        ` : ''}

        <div class="space-y-2">

            <div class="text-xs font-semibold text-slate-300">
                Projection par cryptomonnaie
            </div>

            ${assetResults.map(asset => {

                const config = DCA_ASSETS[asset.symbol];

                return `
                    <div class="bg-surface border border-border rounded-lg p-3 space-y-2">

                        <div class="flex justify-between items-center text-xs">

                            <div class="flex items-center gap-2">

                                <span class="w-2 h-2 rounded-full"
                                      style="background:${config.color}">
                                </span>

                                <span class="${config.textColor}">
                                    ${config.name}
                                </span>

                            </div>

                            <strong class="text-white mono">
                                ${formatEUR(asset.value)}
                            </strong>

                        </div>

                        <div class="flex justify-between text-[10px]">

                            <span class="text-slate-400">
                                Investi : ${formatEUR(asset.amount)}
                            </span>

                            <span class="${pnlColor(asset.growth)} mono">
                                ${asset.growth >= 0 ? '+' : ''}
                                ${asset.growth.toFixed(2)}%
                            </span>

                        </div>

                        <div class="flex justify-between text-[11px]">

                            <span class="text-slate-500">
                                Bénéfice / Perte
                            </span>

                            <span class="${pnlColor(asset.profit)} mono">
                                ${formatSignedEUR(asset.profit)}
                            </span>

                        </div>

                    </div>
                `;

            }).join('')}

        </div>

        <div class="bg-surface border border-border rounded-lg p-3 space-y-2 text-xs">

            <div class="flex justify-between">

                <span class="text-slate-400">
                    Capital disponible avant performance
                </span>

                <span class="text-white mono">
                    ${formatEUR(availableCapital)}
                </span>

            </div>

            <div class="flex justify-between">

                <span class="text-slate-400">
                    Bénéfice estimé
                </span>

                <span class="${pnlColor(profit)} mono">
                    ${formatSignedEUR(profit)}
                </span>

            </div>

            <div class="flex justify-between border-t border-border pt-2">

                <span class="text-white font-bold">
                    Capital futur
                </span>

                <span class="text-white mono font-bold">
                    ${formatEUR(totalValue)}
                </span>

            </div>

        </div>

    `;

    renderSimulationChart(
        name,
        invested,
        cryptoValue,
        remainingCash
    );
}

// ============================================================
// GRAPHIQUE DE SIMULATION
// ============================================================

function renderSimulationChart(
    name,
    invested,
    futureCryptoValue,
    remainingCash
) {

    const id = `sim-chart-${name}`;

    const canvas = document.getElementById(id);

    if (!canvas || typeof Chart === 'undefined') return;

    if (chartInstances[id]) {
        chartInstances[id].destroy();
    }

    chartInstances[id] = new Chart(canvas, {

        type: 'bar',

        data: {

            labels: [
                'Capital de départ',
                'Valeur future'
            ],

            datasets: [
                {
                    label: 'Cryptomonnaies',

                    data: [
                        invested,
                        futureCryptoValue
                    ],

                    backgroundColor: [
                        'rgba(59,130,246,0.65)',
                        futureCryptoValue >= invested
                            ? 'rgba(16,185,129,0.65)'
                            : 'rgba(239,68,68,0.65)'
                    ],

                    borderColor: [
                        '#3b82f6',
                        futureCryptoValue >= invested
                            ? '#10b981'
                            : '#ef4444'
                    ],

                    borderWidth: 1,
                    borderRadius: 5
                },

                {
                    label: 'Liquidités',

                    data: [
                        remainingCash,
                        remainingCash
                    ],

                    backgroundColor: 'rgba(245,158,11,0.55)',
                    borderColor: '#f59e0b',
                    borderWidth: 1,
                    borderRadius: 5
                }
            ]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {

                    display: true,
                    position: 'bottom',

                    labels: {
                        color: '#94a3b8',
                        boxWidth: 10,
                        font: { size: 10 }
                    }
                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            context.dataset.label
                            + ' : '
                            + formatEUR(context.parsed.y)
                    }
                }
            },

            scales: {

                x: {

                    stacked: true,

                    ticks: {
                        color: '#94a3b8',
                        font: { size: 10 }
                    },

                    grid: {
                        display: false
                    }
                },

                y: {

                    stacked: true,
                    beginAtZero: true,

                    ticks: {

                        color: '#64748b',

                        callback: value =>
                            value.toLocaleString('fr-FR') + ' €'
                    },

                    grid: {
                        color: 'rgba(31,38,51,0.4)'
                    }
                }
            }
        }
    });
}

// ============================================================
// AFFICHAGE GLOBAL
// ============================================================

function renderAll() {

    Object.values(chartInstances)
        .forEach(chart => chart.destroy());

    chartInstances = {};

    renderGlobalIndividualWallets();
    renderTradingWallets();
    renderDCAWallets();
    renderDCAPurchasePlans();
}

// ============================================================
// INITIALISATION
// ============================================================

renderAll();

// Chargement initial des cours

fetchCryptoPrices();
fetchPortfolioPrices();
fetchFearAndGreed();

// Prix BTC / ETH / SOL en dollars : toutes les 10 secondes

setInterval(fetchCryptoPrices, 10000);

// Valorisation réelle ETH / SOL / HYPE : toutes les minutes

setInterval(fetchPortfolioPrices, 60000);

// Actualisation des anciens seuils

setInterval(updateDCAPurchaseStatuses, 1000);

// Actualisation du Fear & Greed Index

setInterval(fetchFearAndGreed, 300000);
