import { defineConfig } from 'vite'

export default defineConfig({
  preview: {
    // The preview is reached through worker-specific public hostnames.
    allowedHosts: true
  }
})
