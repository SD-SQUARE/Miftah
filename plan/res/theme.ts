// theme.ts
import { theme } from 'antd';

const { defaultAlgorithm, darkAlgorithm } = theme;

export const miftahTheme = {
  algorithm: defaultAlgorithm, // change to darkAlgorithm for dark mode
  token: {
    // Primary Colors
    colorPrimary: '#D4A017', // Miftah Gold
    colorPrimaryHover: '#e4b437',
    colorPrimaryActive: '#b98a12',

    // Backgrounds
    colorBgLayout: '#0F1A1F',    // Main background
    colorBgContainer: '#1C2A33', // Cards, modals
    colorBgElevated: '#1C2A33',  // Panels
    colorBgSpotlight: '#F4F6F7', // Highlighted sections

    // Text
    colorText: '#F4F6F7',        // Main text
    colorTextSecondary: '#A8B0B5', // Muted text
    colorTextPlaceholder: '#A8B0B5',
    colorTextLightSolid: '#0F1A1F',

    // Borders
    colorBorder: '#2F3E46',
    colorBorderSecondary: '#1C2A33',

    // Semantic colors
    colorSuccess: '#3FBF7F',
    colorInfo: '#2986CC',
    colorWarning: '#E49B27',
    colorError: '#CC3A3A',

    // Border radius
    borderRadiusSM: 4,
    borderRadius: 8,
    borderRadiusLG: 12,

    // Shadows
    boxShadowCard: '0 2px 8px rgba(0,0,0,0.15)',
    boxShadowPopover: '0 4px 16px rgba(0,0,0,0.25)',

    // Other tokens
    motionDurationFast: '0.15s',
    motionDurationMid: '0.25s',
  },
};

export default miftahTheme;
