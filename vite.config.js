import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// Local preview only. The course builds app/ itself, with its own settings.
// For production, the base URL is set to '/kyoto-cherry-bloom/'.
//export default defineConfig({plugins: [react()]});
export default defineConfig({plugins: [react()], base: '/kyoto-cherry-bloom/'});