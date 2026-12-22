<script setup lang="ts">
// Barra fija inferior del formulario: cantidad en euros y botón de guardar (submit del <form>
// de MainForm).
const cantidad = defineModel<string>({ required: true }) // v-model: texto escrito, sin convertir

defineProps<{
  /** Texto del botón ("Guardar gasto", "Enviando…"…). */
  textoBoton: string
}>()
</script>

<template>
  <div class="dock">
    <label class="amount">
      <input
        id="cantidad"
        v-model="cantidad"
        type="text"
        inputmode="decimal"
        placeholder="0,00"
        aria-label="Cantidad"
        autocomplete="off"
        required
      />
      <span class="eur">€</span>
    </label>

    <button type="submit" class="submit">{{ textoBoton }}</button>
  </div>
</template>

<style scoped src="../../estilos/botones.css"></style>

<style scoped>
/* Barra inferior: cantidad y guardar, siempre al alcance del pulgar */
.dock {
  position: sticky;
  bottom: var(--nav-alto);
  display: flex;
  flex-direction: column;
  gap: 28px; /* separa la cantidad de guardar, para no pulsar el botón sin querer */
  margin: 14px -16px 0;
  padding: 10px 16px 16px;
  background: var(--fondo);
  border-top: 1px solid var(--line-suave);
}

/* Cantidad */
.amount {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  cursor: text;
}

.amount input {
  width: 6ch;
  height: 52px; /* fija, para que el formulario no se mueva al escribir */
  box-sizing: border-box;
  max-width: 85%;
  border: none;
  border-bottom: 2px solid transparent;
  text-align: right;
  font-size: 2.4rem;
  line-height: 1.2;
  font-weight: 600;
  color: var(--ink);
  background: transparent;
  padding: 0;
  font-family: inherit;
}

/* El campo crece con el número y así queda centrado */
@supports (field-sizing: content) {
  .amount input {
    field-sizing: content;
    width: auto;
    min-width: 2ch;
  }
}

.amount input:focus {
  outline: none;
  border-bottom-color: var(--brand);
}

.eur {
  font-size: 1.4rem;
  color: var(--tenue);
}

/* En pantallas bajas se aprietan los espacios para que quepa todo */
@media (max-height: 700px) {
  .dock {
    gap: 22px;
    margin-top: 10px;
    padding: 4px 16px 12px;
  }
}
</style>
