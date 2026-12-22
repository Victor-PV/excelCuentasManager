// Punto de entrada: carga los estilos globales y monta App.vue en el <div id="app"> de index.html.
import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

createApp(App).mount('#app')
