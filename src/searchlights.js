import searchLights from './searchlights.mjs'

// For use in a <script>, so that pages can call searchLights()
Object.assign(window, { searchLights: () => searchLights() })
