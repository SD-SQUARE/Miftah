// craco.config.js
const CracoLessPlugin = require('craco-less');

module.exports = {
  plugins: [
    {
      plugin: CracoLessPlugin,
      options: {
        lessLoaderOptions: {
          lessOptions: {
            modifyVars: {
              // Primary Brand Colors
              '@primary-color': '#D4A017',      // --miftah-gold
              '@heading-color': '#F4F6F7',      // main headings
              '@text-color': '#F4F6F7',         // --text-main
              '@text-color-secondary': '#A8B0B5', // --text-muted
              '@text-color-inverse': '#0F1A1F', // --text-invert
              
              // Backgrounds
              '@layout-body-background': '#0F1A1F', // --bg-primary
              '@layout-header-background': '#1C2A33', 
              '@layout-footer-background': '#1C2A33',
              '@component-background': '#1C2A33', // cards, panels
              '@background-color-light': '#F4F6F7', // light bg
              
              // Borders
              '@border-color-base': '#2F3E46', // main borders
              
              // Semantic Colors
              '@success-color': '#3FBF7F',
              '@info-color': '#2986CC',
              '@error-color': '#CC3A3A',
              '@warning-color': '#E49B27',
              
              // Shadows
              '@box-shadow-base': '0 2px 8px rgba(0,0,0,0.15)', // soft shadow
              '@shadow-2': '0 4px 16px rgba(0,0,0,0.25)',        // strong shadow
              
              // Radii
              '@border-radius-base': '8px',    // --radius-md
              '@border-radius-sm': '4px',
              '@border-radius-lg': '12px',
              
              // Buttons
              '@btn-primary-color': '#0F1A1F', 
              '@btn-primary-bg': '#D4A017', 
              '@btn-default-color': '#F4F6F7',
              '@btn-default-bg': '#1C2A33',
              
              // Others
              '@outline-width': '2px',
              '@outline-color': '#D4A017',
            },
            javascriptEnabled: true,
          },
        },
      },
    },
  ],
};
