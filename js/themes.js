// --- THEME DATABASE (10 Dark, 10 Light) ---
// This file just defines the THEMES constant.
const THEMES = [
    // 1. Sapphire / Aqua (Your custom pastel)
    { 
        name: 'Sapphire / Aqua',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#012456', 
                '--color-bg-header': '#012456', 
                '--color-bg-card':   '#022a60', 
                '--color-bg-hover':  '#033a80', 
                '--color-bg-modal':  '#011d46', 
                '--color-bg-input':  '#022a60' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#a5e3e0', 
                '--color-bg-header': '#d5f6fb', 
                '--color-bg-card':   '#d5f6fb', 
                '--color-bg-hover':  '#fefcf9', 
                '--color-bg-modal':  '#d5f6fb', 
                '--color-bg-input':  '#f8f5f0' 
            } 
        }
    },
    // 2. Obsidian / Linen
    { 
        name: 'Obsidian / Linen',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#171717', 
                '--color-bg-header': '#171717', 
                '--color-bg-card':   '#262626', 
                '--color-bg-hover':  '#404040', 
                '--color-bg-modal':  '#1a1a1a', 
                '--color-bg-input':  '#262626' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#e0d4c9', 
                '--color-bg-header': '#fefdfb', 
                '--color-bg-card':   '#faf0e6', 
                '--color-bg-hover':  '#fefdfb', 
                '--color-bg-modal':  '#faf0e6', 
                '--color-bg-input':  '#f7f6f4' 
            } 
        }
    },
    // 3. Forest / Mint
    { 
        name: 'Forest / Mint',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#144431', 
                '--color-bg-header': '#144431', 
                '--color-bg-card':   '#1c503a', 
                '--color-bg-hover':  '#236246', 
                '--color-bg-modal':  '#123c2b', 
                '--color-bg-input':  '#1c503a' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#b7e4c7', 
                '--color-bg-header': '#f6fef9', 
                '--color-bg-card':   '#d8f3dc', 
                '--color-bg-hover':  '#f6fef9', 
                '--color-bg-modal':  '#d8f3dc', 
                '--color-bg-input':  '#f0fbf3' 
            } 
        }
    },
    // 4. Maroon / Rose
    { 
        name: 'Maroon / Rose',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#560118', 
                '--color-bg-header': '#560118', 
                '--color-bg-card':   '#70021f', 
                '--color-bg-hover':  '#8a0326', 
                '--color-bg-modal':  '#460114', 
                '--color-bg-input':  '#70021f' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#eb618f', 
                '--color-bg-header': '#fffafa', 
                '--color-bg-card':   '#f6b8d0', 
                '--color-bg-hover':  '#fffafa', 
                '--color-bg-modal':  '#f6b8d0', 
                '--color-bg-input':  '#fffafa' 
            } 
        }
    },
    // 5. Royal / Tulip
    { 
        name: 'Royal / Tulip',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#311456', 
                '--color-bg-header': '#311456', 
                '--color-bg-card':   '#421b72', 
                '--color-bg-hover':  '#50218a', 
                '--color-bg-modal':  '#211149', 
                '--color-bg-input':  '#421b72' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#974c5e', 
                '--color-bg-header': '#faf9ff', 
                '--color-bg-card':   '#ffa4a9', 
                '--color-bg-hover':  '#faf9ff', 
                '--color-bg-modal':  '#ffa4a9', 
                '--color-bg-input':  '#f4f3f9' 
            } 
        }
    },
    // 6. WildStrawberry / Peach
    { 
        name: 'WildStrawberry / Peach',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#6c023a', 
                '--color-bg-header': '#6c023a', 
                '--color-bg-card':   '#800232', 
                '--color-bg-hover':  '#95033a', 
                '--color-bg-modal':  '#600226', 
                '--color-bg-input':  '#800232' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#fd9a4d', 
                '--color-bg-header': '#fffbf7', 
                '--color-bg-card':   '#fbca9a', 
                '--color-bg-hover':  '#fffbf7', 
                '--color-bg-modal':  '#fbca9a', 
                '--color-bg-input':  '#fefaf4' 
            } 
        }
    },
    // 7. Midnight / PowderBlue 
    { 
        name: 'Midnight / PowderBlue',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#172554', 
                '--color-bg-header': '#172554', 
                '--color-bg-card':   '#1d316d', 
                '--color-bg-hover':  '#244b85', 
                '--color-bg-modal':  '#142047', 
                '--color-bg-input':  '#14316d' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#b2c9e2', 
                '--color-bg-header': '#f7fcff', 
                '--color-bg-card':   '#c4d5e0', 
                '--color-bg-hover':  '#f7fcff', 
                '--color-bg-modal':  '#c4d5e0', 
                '--color-bg-input':  '#f0f8fe' 
            } 
        }
    },
    // 8. Charcoal / Pearl
    { 
        name: 'Charcoal / Pearl',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#292929', 
                '--color-bg-header': '#292929', 
                '--color-bg-card':   '#363636', 
                '--color-bg-hover':  '#444444', 
                '--color-bg-modal':  '#222222', 
                '--color-bg-input':  '#363636' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#00796b', 
                '--color-bg-header': '#e0f7fa', 
                '--color-bg-card':   '#e0f7fa', 
                '--color-bg-hover':  '#f9fafb', 
                '--color-bg-modal':  '#e0f7fa', 
                '--color-bg-input':  '#f3f4f6' 
            } 
        }
    },
    // 9. Umber / Salmon
    { 
        name: 'Umber / Salmon',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#3c2b1e', 
                '--color-bg-header': '#3c2b1e', 
                '--color-bg-card':   '#52392a', 
                '--color-bg-hover':  '#644633', 
                '--color-bg-modal':  '#33241a', 
                '--color-bg-input':  '#52392a' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#e7d27c', 
                '--color-bg-header': '#fffef6', 
                '--color-bg-card':   '#fff8d5', 
                '--color-bg-hover':  '#fffef6', 
                '--color-bg-modal':  '#fff8d5', 
                '--color-bg-input':  '#fbfbea' 
            } 
        }
    },
    // 10. Deep Teal / Plum
    { 
        name: 'Deep Teal / Plum',
        dark: 
        { c: 
            { 
                '--color-bg-main':   '#134d5d', 
                '--color-bg-header': '#134d5d', 
                '--color-bg-card':   '#1a687c', 
                '--color-bg-hover':  '#207e97', 
                '--color-bg-modal':  '#104144', 
                '--color-bg-input':  '#1a687c' 
            } 
        },
        light: 
        { c: 
            { 
                '--color-bg-main':   '#dda0dd',
                '--color-bg-card':   '#f7f9fb',
                '--color-bg-header': '#e6aad2',
                '--color-bg-hover':  '#f7f9fb',
                '--color-bg-modal':  '#e6aad2', 
                '--color-bg-input':  '#f0f3f7' 
            } 
        }
    },
];