import envconfig from '../envconfig.json';

// Helper to replace tokens at runtime
const getConfigValue = (envVarName, defaultValue) => {
  // First, try process.env (for local development)
  if (process.env[envVarName]) {
    return process.env[envVarName];
  }

  // Then, try the token-replaced value from envconfig.json
  const configValue = envconfig[envVarName];
  if (configValue && !configValue.startsWith('#{')) {
    // Token has been replaced by Azure DevOps
    return configValue;
  }

  // Finally, fall back to default
  return defaultValue;
};

/** API Configuration */
export const API_CONFIG = {
  baseUrl: getConfigValue('REACT_APP_API_BASE_URL', 'http://localhost:8000/api'),
  timeout: 30000 // 30 seconds
};

/** Adobe Configuration */
export const ADOBE_CONFIG = {
  clientId: getConfigValue('REACT_APP_ADOBE_CLIENT_ID', '18785eb7d8a8499ab470b0a03d79f1a6')
};

/** Application Configuration */
export const APP_CONFIG = {
  name: 'Reinsurance Treaty Assessment',
  version: '1.0.0'
};
