
let currentTimeframe = 'daily';
let chartInstances = {};
const purchaseMarketPrices = {};
const previewSettings = {};

// ============================================================
// FORMATAGE
// ============================================================

function formatEUR(value) {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR'
    }).format(value);
}

function formatUSD(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
}

function formatSignedEUR(value) {
    return (value >= 0 ? '+' : '-') + formatEUR(Math.abs(value));
}

function formatDate(date) {
    return new Date(date + 'T12:00:00')
        .toLocaleDateString('fr-FR');
}

function pnlColor(value) {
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
        price: price,
        updatedAt: Date.now()
    };

    const priceEl = document.getElementById(`price-${symbol}`);
    const changeEl = document.getElementById(`change-${symbol}`);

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

async function fetchHyperliquidPrice() {

    try {

        const response = await fetch(
            'https://api.coingecko.com/api/v3/simple/price?ids=hyperliquid&vs_currencies=usd&include_24hr_change=true'
        );

        if (!response.ok) {
            throw new Error('HYPE indisponible');
        }

        const data = await response.json();

        if (data.hyperliquid) {

            updateTickerUI(
                'HYPE',
                Number(data.hyperliquid.usd),
                Number(data.hyperliquid.usd_24h_change)
            );

        }

    } catch (error) {

        console.warn('Prix HYPE indisponible', error);

    }

}

function updateTickerTime() {

    const el = document.getElementById('ticker-updated');

    if (el) {

        el.textContent = 'USD • ' +
            new Date().toLocaleTimeString('fr-FR');

    }

}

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
// CALCUL DES STATISTIQUES
// ============================================================

function getWalletTotals(wallet) {

    wallet = wallet || {};

    const initial = Number(wallet.initialCapital || 0);

    const deposits = (wallet.deposits || [])
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const withdrawals = (wallet.withdrawals || [])
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const entries = wallet.dailyPnL || [];

    const pnl = entries.reduce(
        (sum, item) => sum + Number(item.pnl),
        0
    );

    const invested = initial + deposits;

    const current = Math.max(
        0,
        invested - withdrawals + pnl
    );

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

    const wins = entries.filter(item => item.pnl > 0).length;

    const losses = entries.filter(item => item.pnl < 0).length;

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
            labels: labels,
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

                legend: {
                    display: false
                },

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
                        font: {
                            size: 10
                        }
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

    const percentage = target > 0
        ? current / target * 100
        : 0;

    const progress = Math.max(
        0,
        Math.min(100, percentage)
    );

    const remaining = Math.max(
        0,
        target - current
    );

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

    return [...periods].reverse().map(period => {

        return `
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
        `;

    }).join('');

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
                        )}

                        ${metric(
                            'Bénéfice / Perte',
                            formatSignedEUR(pnl),
                            roi.toFixed(2) + '% ROI',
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
                            stats.roi.toFixed(2) + '% ROI',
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

    Object.entries(WALLETS_CONFIG)
        .forEach(([name, wallet]) => {

            const periods = aggregateWalletPeriods(wallet);

            createLineChart(

                `chart-${name}`,

                [
                    'Départ',
                    ...periods.map(period => period.label)
                ],

                [
                    wallet.initialCapital,
                    ...periods.map(period => period.capitalAfter)
                ],

                wallet.accentHex,
                wallet.accentBg

            );

        });

}

// ============================================================
// PORTEFEUILLES DCA REELS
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
                            ${wallet.statusText}
                        </div>
                    ` : ''}

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Capital DCA réel',
                            formatEUR(stats.current),
                            'Déposé : ' + formatEUR(stats.invested)
                        )}

                        ${metric(
                            'Bénéfice DCA',
                            formatSignedEUR(stats.pnl),
                            stats.roi.toFixed(2) + '% ROI',
                            pnlColor(stats.pnl)
                        )}

                    </div>

                    ${metric(
                        'Dernière période',
                        formatSignedEUR(latest?.pnl || 0),
                        latest?.label || 'Aucune donnée',
                        pnlColor(latest?.pnl || 0)
                    )}

                    <div class="text-xs text-slate-400">
                        Évolution du capital DCA
                    </div>

                    <div class="h-44 bg-bg border border-border rounded-lg p-3">

                        <canvas id="dca-chart-${name}"></canvas>

                    </div>

                    <div>

                        <div class="text-xs text-slate-400 mb-2">
                            Historique DCA
                        </div>

                        <div class="space-y-2 max-h-48 overflow-y-auto">

                            ${renderHistory(periods)}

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
                    ` : `
                        <div class="bg-bg border border-purple-500/20 rounded-lg p-3 text-xs text-purple-300">

                            Nouveau calendrier DCA disponible
                            dans la section Plan d'achat.

                        </div>
                    `}

                </section>
            `;

        }).join('');

    Object.entries(DCA_WALLETS_CONFIG)
        .forEach(([name, wallet]) => {

            const periods = aggregateWalletPeriods(wallet);

            createLineChart(

                `dca-chart-${name}`,

                [
                    'Départ',
                    ...periods.map(period => period.label)
                ],

                [
                    wallet.initialCapital,
                    ...periods.map(period => period.capitalAfter)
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
// PLANS D'ACHAT DCA
// ============================================================

function renderDCAPurchasePlans() {

    const container = document.getElementById(
        'dca-purchase-container'
    );

    if (!container) return;

    const assets = {

        ETH: {
            name: 'Ethereum',
            color: '#627eea'
        },

        SOL: {
            name: 'Solana',
            color: '#14b8a6'
        },

        HYPE: {
            name: 'Hyperliquid',
            color: '#34d399'
        }

    };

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

            const allocation = Object.entries(plan.allocation);

            const settings = previewSettings[name] || {
                date: '2027-02-28',
                entry: 1700,
                target: 2200,
                solChange: 0,
                hypeChange: 0
            };

            previewSettings[name] = settings;

            return `
                <section class="bg-surface border border-border rounded-xl p-5 space-y-4">

                    ${header}

                    <!-- BUDGET -->

                    <div class="bg-bg border border-border rounded-lg p-4">

                        <div class="text-xs text-slate-400">
                            Budget total prévu
                        </div>

                        <div class="text-3xl font-bold mono text-white mt-2">
                            ${formatEUR(plan.budget)}
                        </div>

                        <div class="text-[11px] text-slate-500 mt-2">
                            Décembre 2026 — Février 2027
                        </div>

                    </div>

                    <div class="grid grid-cols-2 gap-3">

                        ${metric(
                            'Premier achat',
                            formatEUR(plan.firstPurchase),
                            formatDate(plan.date)
                        )}

                        ${metric(
                            'Dépôts suivants',
                            formatEUR(plan.budget - plan.firstPurchase)
                        )}

                    </div>

                    <!-- CONDITIONS -->

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Conditions du premier achat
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

                            Les deux seuils doivent être atteints.
                            Achat manuel uniquement.

                        </div>

                    </div>

                    <!-- REPARTITION -->

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Répartition totale prévue
                        </div>

                        <div class="flex h-2 rounded-full overflow-hidden">

                            ${allocation.map(([symbol, percentage]) => `

                                <div style="width:${percentage}%; background:${assets[symbol].color}"></div>

                            `).join('')}

                        </div>

                        ${allocation.map(([symbol, percentage]) => `

                            <div class="flex justify-between items-center gap-2 text-xs">

                                <div class="flex items-center gap-2">

                                    <span class="w-2 h-2 rounded-full"
                                          style="background:${assets[symbol].color}">
                                    </span>

                                    <span class="text-slate-300">
                                        ${assets[symbol].name}
                                    </span>

                                </div>

                                <div class="text-right">

                                    <div class="text-white mono font-bold">

                                        ${formatEUR(plan.budget * percentage / 100)}

                                    </div>

                                    <div class="text-[10px] text-slate-400">

                                        ${percentage}%

                                    </div>

                                </div>

                            </div>

                        `).join('')}

                    </div>

                    <!-- CALENDRIER -->

                    <div class="bg-bg border border-border rounded-lg p-3.5 space-y-3">

                        <div class="text-xs font-semibold text-slate-300">
                            Calendrier des dépôts
                        </div>

                        ${plan.schedule.map((step, index) => {

                            const cumulative = plan.schedule
                                .slice(0, index + 1)
                                .reduce(
                                    (sum, item) => sum + item.amount,
                                    0
                                );

                            const progress =
                                cumulative / plan.budget * 100;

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

                                    <div class="grid grid-cols-3 gap-1 text-[10px] mono">

                                        <span class="text-blue-300">
                                            ETH ${formatEUR(step.amount * plan.allocation.ETH / 100)}
                                        </span>

                                        <span class="text-teal-300">
                                            SOL ${formatEUR(step.amount * plan.allocation.SOL / 100)}
                                        </span>

                                        <span class="text-emerald-300">
                                            HYPE ${formatEUR(step.amount * plan.allocation.HYPE / 100)}
                                        </span>

                                    </div>

                                    <div class="flex justify-between text-[10px] text-slate-500">

                                        <span>Cumul prévu</span>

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

                        }).join('')}

                    </div>

                    <!-- FUTURE PREVIEW -->

                    <div class="bg-bg border border-purple-500/30 rounded-lg p-4 space-y-4">

                        <div>

                            <div class="text-sm font-bold text-purple-300">
                                FUTURE PREVIEW
                            </div>

                            <div class="text-[11px] text-slate-500 mt-1">
                                Simulation Janvier / Février 2027
                            </div>

                        </div>

                        <!-- HORIZON -->

                        <label class="block text-xs text-slate-400">

                            Horizon

                            <select id="sim-date-${name}"
                                    onchange="updatePurchasePreview('${name}')"
                                    class="w-full mt-2 bg-surface border border-border rounded-lg p-2.5 text-white">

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

                        <!-- PRIX ETH -->

                        <div class="grid grid-cols-2 gap-3">

                            <label class="text-xs text-slate-400">

                                Prix moyen ETH ($)

                                <input id="sim-entry-${name}"
                                       type="number"
                                       min="1"
                                       step="any"
                                       value="${settings.entry}"
                                       oninput="updatePurchasePreview('${name}')"
                                       class="w-full mt-2 bg-surface border border-border rounded-lg p-2 text-white mono">

                            </label>

                            <label class="text-xs text-slate-400">

                                Prix futur ETH ($)

                                <input id="sim-target-${name}"
                                       type="number"
                                       min="1"
                                       step="any"
                                       value="${settings.target}"
                                       oninput="updatePurchasePreview('${name}')"
                                       class="w-full mt-2 bg-surface border border-border rounded-lg p-2 text-white mono">

                            </label>

                        </div>

                        <!-- PERFORMANCE SOL ET HYPE -->

                        <div class="grid grid-cols-2 gap-3">

                            <label class="text-xs text-slate-400">

                                Performance SOL (%)

                                <input id="sim-sol-${name}"
                                       type="number"
                                       min="-100"
                                       step="any"
                                       value="${settings.solChange}"
                                       oninput="updatePurchasePreview('${name}')"
                                       class="w-full mt-2 bg-surface border border-border rounded-lg p-2 text-white mono">

                            </label>

                            <label class="text-xs text-slate-400">

                                Performance HYPE (%)

                                <input id="sim-hype-${name}"
                                       type="number"
                                       min="-100"
                                       step="any"
                                       value="${settings.hypeChange}"
                                       oninput="updatePurchasePreview('${name}')"
                                       class="w-full mt-2 bg-surface border border-border rounded-lg p-2 text-white mono">

                            </label>

                        </div>

                        <div id="sim-result-${name}"
                             class="space-y-3">

                        </div>

                        <div class="h-40 bg-surface rounded-lg p-2">

                            <canvas id="sim-chart-${name}"></canvas>

                        </div>

                        <div class="text-[10px] text-slate-500 leading-relaxed">

                            Simulation hypothétique, hors frais et à taux
                            de change EUR/USD constant.

                            Tous les dépôts arrivés à échéance sont
                            supposés investis selon la répartition prévue.

                            Les cours futurs ne sont pas garantis.

                        </div>

                    </div>

                </section>
            `;

        }).join('');

    updateDCAPurchaseStatuses();

    Object.keys(DCA_PURCHASE_PLANS)
        .forEach(name => {

            if (DCA_PURCHASE_PLANS[name]) {
                updatePurchasePreview(name);
            }

        });

}

// ============================================================
// VERIFICATION DES CONDITIONS DE PRIX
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

            const allReached = states.every(
                state => state === true
            );

            const unknown = states.some(
                state => state === null
            );

            const parts = new Intl.DateTimeFormat(
                'fr-FR',
                {
                    timeZone: 'Europe/Paris',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                }
            ).formatToParts(new Date());

            const part = type =>
                parts.find(item => item.type === type).value;

            const today =
                `${part('year')}-${part('month')}-${part('day')}`;

            overall.className =
                'border-t border-border pt-3 text-xs text-slate-400';

            if (unknown) {

                overall.textContent =
                    'Conditions non vérifiables';

            } else if (allReached) {

                if (today === plan.date) {

                    overall.textContent =
                        'Conditions réunies — achat manuel prévu aujourd’hui';

                    overall.className =
                        'border-t border-border pt-3 text-xs text-emerald-400';

                } else if (today < plan.date) {

                    overall.textContent =
                        'Seuils atteints — attente de la date prévue';

                } else {

                    overall.textContent =
                        'Seuils atteints — date prévue dépassée';

                }

            } else {

                overall.textContent =
                    'Conditions de prix non réunies';

            }

        });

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

    const entry = Number(document.getElementById(
        `sim-entry-${name}`
    ).value);

    const target = Number(document.getElementById(
        `sim-target-${name}`
    ).value);

    const solChange = Number(document.getElementById(
        `sim-sol-${name}`
    ).value);

    const hypeChange = Number(document.getElementById(
        `sim-hype-${name}`
    ).value);

    previewSettings[name] = {
        date,
        entry,
        target,
        solChange,
        hypeChange
    };

    if (
        ![entry, target, solChange, hypeChange].every(Number.isFinite)
        || entry <= 0
        || target <= 0
        || solChange < -100
        || hypeChange < -100
    ) {

        result.innerHTML = `
            <div class="text-xs text-red-400">
                Vérifie les prix et les performances saisis.
            </div>
        `;

        const chart = chartInstances[`sim-chart-${name}`];

        if (chart) {
            chart.destroy();
            delete chartInstances[`sim-chart-${name}`];
        }

        return;

    }

    // Seulement les dépôts prévus avant l'horizon choisi.

    const invested = plan.schedule
        .filter(step => step.date <= date)
        .reduce((sum, step) => sum + step.amount, 0);

    const ethInvested =
        invested * plan.allocation.ETH / 100;

    const solInvested =
        invested * plan.allocation.SOL / 100;

    const hypeInvested =
        invested * plan.allocation.HYPE / 100;

    // Performances des actifs.

    const ethPerformance =
        (target / entry - 1) * 100;

    const ethValue =
        ethInvested * target / entry;

    const solValue =
        solInvested * (1 + solChange / 100);

    const hypeValue =
        hypeInvested * (1 + hypeChange / 100);

    const totalValue =
        ethValue + solValue + hypeValue;

    const profit =
        totalValue - invested;

    const roi = invested > 0
        ? profit / invested * 100
        : 0;

    result.innerHTML = `

        <div class="border-t border-border pt-3">

            <div class="text-[11px] text-slate-400">
                Valeur future simulée
            </div>

            <div class="text-3xl font-bold mono mt-1 ${pnlColor(profit)}">

                ${formatEUR(totalValue)}

            </div>

            <div class="text-xs mono mt-1 ${pnlColor(profit)}">

                ${formatSignedEUR(profit)}
                (${roi >= 0 ? '+' : ''}${roi.toFixed(2)}%)

            </div>

        </div>

        <div class="grid grid-cols-2 gap-2">

            ${metric(
                'Capital investi',
                formatEUR(invested)
            )}

            ${metric(
                'Bénéfice estimé',
                formatSignedEUR(profit),
                '',
                pnlColor(profit)
            )}

        </div>

        <div class="space-y-2">

            <div class="bg-surface border border-border rounded-lg p-3">

                <div class="flex justify-between text-xs">

                    <span class="text-blue-300">
                        Ethereum
                    </span>

                    <strong class="text-white mono">
                        ${formatEUR(ethValue)}
                    </strong>

                </div>

                <div class="flex justify-between text-[10px] mt-1">

                    <span class="text-slate-500">
                        Investi : ${formatEUR(ethInvested)}
                    </span>

                    <span class="${pnlColor(ethPerformance)}">

                        ${ethPerformance >= 0 ? '+' : ''}
                        ${ethPerformance.toFixed(2)}%

                    </span>

                </div>

            </div>

            <div class="bg-surface border border-border rounded-lg p-3">

                <div class="flex justify-between text-xs">

                    <span class="text-teal-300">
                        Solana
                    </span>

                    <strong class="text-white mono">
                        ${formatEUR(solValue)}
                    </strong>

                </div>

                <div class="flex justify-between text-[10px] mt-1">

                    <span class="text-slate-500">
                        Investi : ${formatEUR(solInvested)}
                    </span>

                    <span class="${pnlColor(solChange)}">

                        ${solChange >= 0 ? '+' : ''}
                        ${solChange.toFixed(2)}%

                    </span>

                </div>

            </div>

            <div class="bg-surface border border-border rounded-lg p-3">

                <div class="flex justify-between text-xs">

                    <span class="text-emerald-300">
                        Hyperliquid
                    </span>

                    <strong class="text-white mono">
                        ${formatEUR(hypeValue)}
                    </strong>

                </div>

                <div class="flex justify-between text-[10px] mt-1">

                    <span class="text-slate-500">
                        Investi : ${formatEUR(hypeInvested)}
                    </span>

                    <span class="${pnlColor(hypeChange)}">

                        ${hypeChange >= 0 ? '+' : ''}
                        ${hypeChange.toFixed(2)}%

                    </span>

                </div>

            </div>

        </div>

    `;

    renderSimulationChart(
        name,
        invested,
        totalValue
    );

}

// ============================================================
// GRAPHIQUE DE SIMULATION
// ============================================================

function renderSimulationChart(name, invested, futureValue) {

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
                'Investissement',
                'Valeur simulée'
            ],

            datasets: [{

                data: [
                    invested,
                    futureValue
                ],

                backgroundColor: [
                    'rgba(59,130,246,0.5)',
                    futureValue >= invested
                        ? 'rgba(16,185,129,0.5)'
                        : 'rgba(239,68,68,0.5)'
                ],

                borderColor: [
                    '#3b82f6',
                    futureValue >= invested
                        ? '#10b981'
                        : '#ef4444'
                ],

                borderWidth: 1,
                borderRadius: 6

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            formatEUR(context.parsed.y)

                    }

                }

            },

            scales: {

                x: {

                    ticks: {

                        color: '#94a3b8',

                        font: {
                            size: 10
                        }

                    },

                    grid: {
                        display: false
                    }

                },

                y: {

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

fetchCryptoPrices();

fetchHyperliquidPrice();

fetchFearAndGreed();

// Actualisation des cours BTC / ETH / SOL.

setInterval(fetchCryptoPrices, 10000);

// Actualisation HYPE toutes les 60 secondes.

setInterval(fetchHyperliquidPrice, 60000);

// Actualisation des conditions DCA.

setInterval(updateDCAPurchaseStatuses, 1000);

// Actualisation du sentiment du marché.

setInterval(fetchFearAndGreed, 300000);
