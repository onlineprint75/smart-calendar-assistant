/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "#09090b", // zinc-950
                surface: "#18181b", // zinc-900
                primary: "#fafafa", // zinc-50
                accent: "#3b82f6", // blue-500
            }
        },
    },
    plugins: [],
}
