// Punto de entrada: carga los estilos globales y monta App.vue en el <div id="app"> de index.html.
import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { iniciarCola } from './composables/useCola'

// Alto real de la ventana en la variable CSS --alto-ventana (la usa .marco en App.vue).
// Se registra antes de montar la app para que su "resize" llegue antes que el de los componentes
// que miden (RejillaCategorias), y así midan ya con el alto nuevo
function fijarAltoVentana() {
  document.documentElement.style.setProperty('--alto-ventana', `${window.innerHeight}px`)
}
fijarAltoVentana()
window.addEventListener('resize', fijarAltoVentana)

createApp(App).mount('#app')

// Envía lo que quedara sin enviar y vuelve a intentarlo cuando vuelve la red o la app
iniciarCola()
