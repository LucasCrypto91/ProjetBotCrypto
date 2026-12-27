// ============================================================
// 1. OBJECTIFS ET COULEURS
// ============================================================

const GLOBAL_GOALS_CONFIG = {
    Lucas: {
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        accentHex: '#f59e0b',
        badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        dotClass: 'bg-amber-400'
    },

    Raphael: {
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        accentHex: '#3b82f6',
        badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
        dotClass: 'bg-blue-400'
    },

    Matteo: {
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        accentHex: '#10b981',
        badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        dotClass: 'bg-emerald-400'
    }
};

// ============================================================
// 2. WALLETS TRADING
// ============================================================

const WALLETS_CONFIG = {
    Lucas: {
        role: 'TRADER',
        initialCapital: 5000,
        targetCapital: 100000,
        nextDeposit: '...',
        accentHex: '#f59e0b',
        accentBg: 'rgba(245, 158, 11, 0.10)',
        borderClass: 'border-border',
        badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        dotClass: 'bg-amber-400',

        deposits: [
            { date: '2026-11-12', amount: 5000.00 },
            { date: '2026-11-17', amount: 50000.00 },
            { date: '2026-11-18', amount: 10350.00 }
        ],

        withdrawals: [],

        dailyPnL: [
            { date: '2026-10-28', pnl: 1310.20 },
            { date: '2026-11-03', pnl: 4220.41 },
            { date: '2026-11-10', pnl: 2340.54 },
            { date: '2026-11-16', pnl: 4510.32 },
            { date: '2026-11-17', pnl: 14611.21 },
            { date: '2026-11-18', pnl: -1613.29 },
            { date: '2026-11-19', pnl: 709.98 },
            { date: '2026-11-20', pnl: 830.42 },
            { date: '2026-11-21', pnl: 490.88 },
            { date: '2026-11-22', pnl: 1055.21 },
            { date: '2026-11-23', pnl: -284.30 },
            { date: '2026-11-24', pnl: -402.91 },
            { date: '2026-11-25', pnl: -333.43 },
            { date: '2026-11-26', pnl: 1012.18 },
            { date: '2026-11-27', pnl: -532.41 },
            { date: '2026-11-28', pnl: -105.52 },
            { date: '2026-11-29', pnl: 350.88 },
            { date: '2026-11-30', pnl: 510.61 },
            { date: '2026-12-01', pnl: 155.95 },
            { date: '2026-12-02', pnl: -1002.01 },
            { date: '2026-12-03', pnl: -830.99 },
            { date: '2026-12-04', pnl: -312.36 },
            { date: '2026-12-05', pnl: 2131.29 },
            { date: '2026-12-06', pnl: 932.17 },
            { date: '2026-12-07', pnl: 2321.42 },
            { date: '2026-12-08', pnl: 535.45 },
            { date: '2026-12-09', pnl: 1358.92 },
            { date: '2026-12-10', pnl: -637.31 },
            { date: '2026-12-11', pnl: -233.22 },
            { date: '2026-12-12', pnl: 845.52 },
            { date: '2026-12-13', pnl: 1497.58 },
            { date: '2026-12-14', pnl: -562.51 },
            { date: '2026-12-15', pnl: -621.85 },
            { date: '2026-12-16', pnl: 525.02 },
            { date: '2026-12-17', pnl: 1571.06 },
            { date: '2026-12-18', pnl: 383.43 },
            { date: '2026-12-19', pnl: 1349.40 },
            { date: '2026-12-20', pnl: 429.00 },
            { date: '2026-12-21', pnl: -335.00 },
            { date: '2026-12-22', pnl: -48.22 },
            { date: '2026-12-23', pnl: 571.00 },
            { date: '2026-12-24', pnl: 332.00 },
            { date: '2026-12-25', pnl: 512.34 }
        ]
    },

    Raphael: {
        role: 'TRADER',
        initialCapital: 1100,
        targetCapital: 10000,
        targetNote: 'Objectif 100k 2027',
        nextDeposit: null,
        accentHex: '#3b82f6',
        accentBg: 'rgba(59, 130, 246, 0.10)',
        borderClass: 'border-border',
        badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
        dotClass: 'bg-blue-400',

        deposits: [
            { date: '2026-11-16', amount: 550.00 },
            { date: '2026-11-17', amount: 575.00 }
        ],

        withdrawals: [],

        dailyPnL: [
            { date: '2026-11-13', pnl: 17.32 },
            { date: '2026-11-14', pnl: 18.58 },
            { date: '2026-11-15', pnl: 32.52 },
            { date: '2026-11-16', pnl: 44.13 },
            { date: '2026-11-17', pnl: 97.32 },
            { date: '2026-11-18', pnl: -32.53 },
            { date: '2026-11-19', pnl: 46.38 },
            { date: '2026-11-20', pnl: 31.23 },
            { date: '2026-11-21', pnl: 23.83 },
            { date: '2026-11-22', pnl: 35.88 },
            { date: '2026-11-23', pnl: -15.58 },
            { date: '2026-11-24', pnl: -21.93 },
            { date: '2026-11-25', pnl: -1.97 },
            { date: '2026-11-26', pnl: 33.20 },
            { date: '2026-11-27', pnl: -18.76 },
            { date: '2026-11-28', pnl: -5.02 },
            { date: '2026-11-29', pnl: 12.13 },
            { date: '2026-11-30', pnl: 16.71 },
            { date: '2026-12-01', pnl: 5.74 },
            { date: '2026-12-02', pnl: -35.43 },
            { date: '2026-12-03', pnl: -24.58 },
            { date: '2026-12-04', pnl: -12.41 },
            { date: '2026-12-05', pnl: 117.24 },
            { date: '2026-12-06', pnl: 36.97 },
            { date: '2026-12-07', pnl: 116.44 },
            { date: '2026-12-08', pnl: 29.65 },
            { date: '2026-12-09', pnl: 86.12 },
            { date: '2026-12-10', pnl: -17.39 },
            { date: '2026-12-11', pnl: -11.69 },
            { date: '2026-12-12', pnl: 23.07 },
            { date: '2026-12-13', pnl: 55.37 },
            { date: '2026-12-14', pnl: -39.11 },
            { date: '2026-12-15', pnl: -49.98 },
            { date: '2026-12-16', pnl: 40.11 },
            { date: '2026-12-17', pnl: 153.17 },
            { date: '2026-12-18', pnl: 31.62 },
            { date: '2026-12-19', pnl: 119.20 },
            { date: '2026-12-20', pnl: 29.26 },
            { date: '2026-12-21', pnl: -35.58 },
            { date: '2026-12-22', pnl: -48.22 },
            { date: '2026-12-23', pnl: 57.99 },
            { date: '2026-12-24', pnl: 33.92 },
            { date: '2026-12-25', pnl: 61.23 }
        ]
    },

    Matteo: {
        role: 'TRADER',
        initialCapital: 1100,
        targetCapital: 10000,
        targetNote: 'Objectif 100k 2027',
        nextDeposit: null,
        accentHex: '#10b981',
        accentBg: 'rgba(16, 185, 129, 0.10)',
        borderClass: 'border-border',
        badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        dotClass: 'bg-emerald-400',

        deposits: [
            { date: '2026-11-16', amount: 550.00 },
            { date: '2026-11-18', amount: 575.00 }
        ],

        withdrawals: [],

        dailyPnL: [
            { date: '2026-11-13', pnl: 17.32 },
            { date: '2026-11-14', pnl: 18.58 },
            { date: '2026-11-15', pnl: 32.52 },
            { date: '2026-11-16', pnl: 44.13 },
            { date: '2026-11-17', pnl: 51.33 },
            { date: '2026-11-18', pnl: -31.33 },
            { date: '2026-11-19', pnl: 43.91 },
            { date: '2026-11-20', pnl: 29.11 },
            { date: '2026-11-21', pnl: 22.54 },
            { date: '2026-11-22', pnl: 34.87 },
            { date: '2026-11-23', pnl: -14.75 },
            { date: '2026-11-24', pnl: -20.93 },
            { date: '2026-11-25', pnl: -1.31 },
            { date: '2026-11-26', pnl: -17.64 },
            { date: '2026-11-27', pnl: -16.99 },
            { date: '2026-11-28', pnl: -4.33 },
            { date: '2026-11-29', pnl: 11.44 },
            { date: '2026-11-30', pnl: 14.12 },
            { date: '2026-12-01', pnl: 5.11 },
            { date: '2026-12-02', pnl: -33.21 },
            { date: '2026-12-03', pnl: -22.85 },
            { date: '2026-12-04', pnl: -12.05 },
            { date: '2026-12-05', pnl: 113.82 },
            { date: '2026-12-06', pnl: 35.75 },
            { date: '2026-12-07', pnl: 111.61 },
            { date: '2026-12-08', pnl: 27.32 },
            { date: '2026-12-09', pnl: 81.43 },
            { date: '2026-12-10', pnl: -16.19 },
            { date: '2026-12-11', pnl: -10.95 },
            { date: '2026-12-12', pnl: 22.44 },
            { date: '2026-12-13', pnl: 54.51 },
            { date: '2026-12-14', pnl: -37.13 },
            { date: '2026-12-15', pnl: -47.85 },
            { date: '2026-12-16', pnl: 38.25 },
            { date: '2026-12-17', pnl: 149.74 },
            { date: '2026-12-18', pnl: 30.15 },
            { date: '2026-12-19', pnl: 117.24 },
            { date: '2026-12-20', pnl: 27.56 },
            { date: '2026-12-21', pnl: -34.12 },
            { date: '2026-12-22', pnl: -45.23 },
            { date: '2026-12-23', pnl: 56.78 },
            { date: '2026-12-24', pnl: 31.34 },
            { date: '2026-12-25', pnl: 59.75 }
        ]
    }
};

// ============================================================
// 3. WALLETS DCA RÉELS
// ============================================================

const DCA_WALLETS_CONFIG = {
    Lucas: {
        status: 'ACTIF',
        initialCapital: 10000,
        pendingAmount: 0,
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        nextDeposit: 'Dépôt de 1 000 € toutes les 2 semaines',
        biweeklyDeposit: 1000,
        monthlyRate: 0.60,
        forecastMonths: 6,
        accentHex: '#f59e0b',
        accentBg: 'rgba(245, 158, 11, 0.10)',
        dotClass: 'bg-amber-400',

        deposits: [],
        withdrawals: [],

        dailyPnL: [
            { date: '2026-11-19', pnl: 0.00 }
        ]
    },

    Raphael: {
        status: 'ACTIF',
        initialCapital: 0,
        pendingAmount: 0,
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        nextDeposit: '500 € le 02/02/2027',
        accentHex: '#3b82f6',
        accentBg: 'rgba(59, 130, 246, 0.10)',
        dotClass: 'bg-blue-400',

        holdings: {
            ETH: 4.01,
            SOL: 48.553,
            HYPE: 14.2
        },

        deposits: [
            { date: '2026-12-22', amount: 3000 },
            { date: '2026-12-23', amount: 2000 },
            { date: '2026-12-24', amount: 300 },
            { date: '2026-12-24', amount: 200 },
            { date: '2026-12-24', amount: 300 },
            { date: '2026-12-25', amount: 500 },
            { date: '2026-12-26', amount: 500 },
            { date: '2026-12-26', amount: 1000 },
            { date: '2026-12-26', amount: 600 }
        ],

        withdrawals: [],
        dailyPnL: []
    },

    Matteo: {
        status: 'ACTIF',
        initialCapital: 0,
        pendingAmount: 0,
        targetCapital: 100000,
        targetNote: "Objectif fin d'année 2027",
        nextDeposit: '500 € le 02/02/2027',
        accentHex: '#10b981',
        accentBg: 'rgba(16, 185, 129, 0.10)',
        dotClass: 'bg-emerald-400',

        holdings: {
            ETH: 4.01,
            SOL: 48.553,
            HYPE: 14.2
        },

        deposits: [
            { date: '2026-12-22', amount: 3000 },
            { date: '2026-12-23', amount: 2000 },
            { date: '2026-12-24', amount: 300 },
            { date: '2026-12-24', amount: 200 },
            { date: '2026-12-24', amount: 300 },
            { date: '2026-12-25', amount: 500 },
            { date: '2026-12-26', amount: 500 },
            { date: '2026-12-26', amount: 1000 },
            { date: '2026-12-26', amount: 600 }
        ],

        withdrawals: [],
        dailyPnL: []
    }
};

// ============================================================
// 4. PLANS D'ACHAT DCA
// ============================================================

const DCA_PURCHASE_PLANS = {
    Lucas: null,

    Raphael: {
        budget: 8000,
        scheduledBudget: 6500,
        cashReserve: 1500,

        firstPurchase: 3000,
        date: '2026-12-22',

        reserveNote: 'Liquidités réservées aux opportunités de marché.',

        schedule: [
            {
                date: '2026-12-22',
                time: '04:00',
                amount: 3000,
                executed: true,
                amounts: {
                    ETH: 1500,
                    SOL: 750,
                    HYPE: 750
                }
            },

            {
                date: '2026-12-23',
                amount: 500,
                executed: true,
                amounts: {
                    ETH: 500,
                    SOL: 0,
                    HYPE: 0
                }
            },

            {
                date: '2026-12-23',
                amount: 2000,
                executed: true,
                amounts: {
                    ETH: 1000,
                    SOL: 1000,
                    HYPE: 0
                }
            },

            {
                date: '2026-12-24',
                amount: 500,
                executed: true,
                amounts: {
                    ETH: 500,
                    SOL: 0,
                    HYPE: 0
                }
            },

            {
                date: '2027-02-02',
                amount: 500
            }
        ],

        thresholds: {
            ETH: 1700,
            SOL: 80
        },

        allocation: {
            ETH: 60,
            SOL: 30,
            HYPE: 10
        },

        preview: {
            date: '2027-02-28',
            ethEntry: 1700,
            ethGrowth: 30,
            solGrowth: 30,
            hypeGrowth: 30,
            reserveUsed: 0
        }
    },

    Matteo: {
        budget: 8000,
        scheduledBudget: 6500,
        cashReserve: 1500,

        firstPurchase: 3000,
        date: '2026-12-22',

        reserveNote: 'Liquidités réservées aux opportunités de marché.',

        schedule: [
            {
                date: '2026-12-22',
                time: '04:00',
                amount: 3000,
                executed: true,
                amounts: {
                    ETH: 1500,
                    SOL: 750,
                    HYPE: 750
                }
            },

            {
                date: '2026-12-23',
                amount: 500,
                executed: true,
                amounts: {
                    ETH: 500,
                    SOL: 0,
                    HYPE: 0
                }
            },

            {
                date: '2026-12-23',
                amount: 2000,
                executed: true,
                amounts: {
                    ETH: 1000,
                    SOL: 1000,
                    HYPE: 0
                }
            },

            {
                date: '2026-12-24',
                amount: 500,
                executed: true,
                amounts: {
                    ETH: 500,
                    SOL: 0,
                    HYPE: 0
                }
            },

            {
                date: '2027-02-02',
                amount: 500
            }
        ],

        thresholds: {
            ETH: 1700,
            SOL: 80
        },

        allocation: {
            ETH: 60,
            SOL: 30,
            HYPE: 10
        },

        preview: {
            date: '2027-02-28',
            ethEntry: 1700,
            ethGrowth: 30,
            solGrowth: 30,
            hypeGrowth: 30,
            reserveUsed: 0
        }
    }
};

// ============================================================
// 5. BÉNÉFICE CUMULÉ DE LA JOURNÉE
// ============================================================

(function () {

    // Formatage des montants en euros

    function formatDailyAmount(amount) {

        if (!Number.isFinite(amount)) {
            return '—';
        }

        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'EUR',
            signDisplay: 'always'
        }).format(amount);
    }

    // Couleur selon le bénéfice ou la perte

    function getDailyColor(amount) {

        if (!Number.isFinite(amount)) {
            return 'text-slate-400';
        }

        return amount >= 0
            ? 'text-emerald-400'
            : 'text-red-400';
    }

    // Calcul du bénéfice total de la dernière journée

    function calculateDailyTeamPnL() {

        const wallets = Object.entries(WALLETS_CONFIG)
            .map(([name, wallet]) => ({
                name,
                dotClass: wallet.dotClass,
                entries: (wallet.dailyPnL || []).filter(
                    entry =>
                        typeof entry.date === 'string' &&
                        Number.isFinite(entry.pnl)
                )
            }));

        const latestDate = wallets
            .flatMap(wallet =>
                wallet.entries.map(entry => entry.date)
            )
            .sort()
            .pop() || null;

        const traders = wallets.map(wallet => {

            const dailyEntries = wallet.entries.filter(
                entry => entry.date === latestDate
            );

            const cents = dailyEntries.reduce(
                (sum, entry) =>
                    sum + Math.round(entry.pnl * 100),
                0
            );

            return {
                name: wallet.name,
                dotClass: wallet.dotClass,
                pnl: dailyEntries.length > 0
                    ? cents / 100
                    : null
            };
        });

        const reported = traders.filter(
            trader => trader.pnl !== null
        );

        const total = reported.length > 0
            ? reported.reduce(
                (sum, trader) =>
                    sum + Math.round(trader.pnl * 100),
                0
            ) / 100
            : NaN;

        return {
            date: latestDate,
            total,
            traders,
            reportedCount: reported.length
        };
    }

    // Création de la nouvelle case en haut du site

    function displayDailyTeamPnL() {

        const container = document.getElementById(
            'global-wallets-container'
        );

        if (!container) return;

        const parentSection = container.closest('section');

        if (!parentSection) return;

        let card = document.getElementById(
            'daily-cumulative-pnl'
        );

        if (!card) {

            card = document.createElement('section');

            card.id = 'daily-cumulative-pnl';

            card.className =
                'bg-surface border border-border rounded-xl p-5 mb-6';

            parentSection.prepend(card);
        }

        const {
            date,
            total,
            traders,
            reportedCount
        } = calculateDailyTeamPnL();

        const displayDate = date
            ? date.split('-').reverse().join('/')
            : 'Aucune donnée';

        card.innerHTML = `

            <div class="flex flex-col lg:flex-row
                        lg:items-center lg:justify-between gap-5">

                <div>

                    <h2 class="text-xs font-semibold uppercase
                               tracking-wider text-slate-400">

                        BÉNÉFICE CUMULÉ DE LA JOURNÉE

                    </h2>

                    <div class="mono text-3xl font-bold mt-2
                                ${getDailyColor(total)}">

                        ${formatDailyAmount(total)}

                    </div>

                    <div class="text-xs text-slate-500 mt-1">

                        Dernière journée enregistrée :
                        ${displayDate}

                    </div>

                    ${
                        reportedCount > 0 &&
                        reportedCount < traders.length
                            ? `
                                <div class="text-xs text-amber-400 mt-1">
                                    Total partiel :
                                    ${reportedCount}/${traders.length}
                                    résultats renseignés
                                </div>
                            `
                            : ''
                    }

                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3
                            gap-3 lg:min-w-[50%]">

                    ${traders.map(trader => `

                        <div class="bg-bg border border-border
                                    rounded-lg px-4 py-3">

                            <div class="flex items-center gap-2
                                        text-xs text-slate-400">

                                <span class="w-2 h-2 rounded-full
                                             ${trader.dotClass}">
                                </span>

                                ${trader.name}

                            </div>

                            <div class="mono font-bold mt-1
                                        ${getDailyColor(trader.pnl)}">

                                ${formatDailyAmount(trader.pnl)}

                            </div>

                        </div>

                    `).join('')}

                </div>

            </div>

        `;
    }

    // Affichage automatique au chargement de la page

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            displayDailyTeamPnL,
            { once: true }
        );

    } else {

        displayDailyTeamPnL();

    }

})();