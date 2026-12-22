// Token de acceso y panel de Ajustes de la pantalla Nuevo.
import { ref } from 'vue'
import { CLAVE_TOKEN } from '../config'

/**
 * Estado del token y del panel de Ajustes.
 * Efectos: lee el token de localStorage al crearse y lo escribe al guardar.
 * @param alGuardar se llama después de guardar el token (para volver a pedir el catálogo)
 * @returns `token` (el guardado), `tokenInput` (lo escrito en el panel), `showAjustes`, y las
 * funciones `guardarToken`, `toggleAjustes` y `abrirAjustes`
 */
export function useToken(alGuardar: () => void) {
  const token = ref(localStorage.getItem(CLAVE_TOKEN) ?? '')
  const tokenInput = ref(token.value)
  const showAjustes = ref(!token.value) // sin token, el panel se abre solo

  function guardarToken() {
    token.value = tokenInput.value.trim()
    localStorage.setItem(CLAVE_TOKEN, token.value)
    showAjustes.value = !token.value
    alGuardar()
  }

  function toggleAjustes() {
    tokenInput.value = token.value // descarta lo escrito y no guardado
    showAjustes.value = !showAjustes.value
  }

  // La usa la pantalla Registros (a través de App.vue) cuando falta el token
  function abrirAjustes() {
    tokenInput.value = token.value
    showAjustes.value = true
  }

  return { token, tokenInput, showAjustes, guardarToken, toggleAjustes, abrirAjustes }
}
