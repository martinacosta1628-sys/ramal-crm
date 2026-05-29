# Nuevos módulos para agregar al CRM — Ramal Viajes

## Archivos en este paquete

- `KanbanPipeline.tsx` — Pipeline interactivo en modo kanban
- `LoginScreen.tsx` — Pantalla de login con PIN para Martín

---

## 1. Integrar LoginScreen

### Pasos exactos:

**1. Copiar el archivo**
```bash
cp LoginScreen.tsx src/components/layout/LoginScreen.tsx
```

**2. Modificar App.tsx** — agregar AuthGuard:
```tsx
import LoginScreen, { isSessionValid } from '@/components/layout/LoginScreen'
import { useState } from 'react'

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState(isSessionValid())
  if (!auth) return <LoginScreen onSuccess={() => setAuth(true)} />
  return <>{children}</>
}

// En las rutas, envolver el Layout:
<Route path="/" element={<AuthGuard><Layout /></AuthGuard>}>
```

**3. Agregar variables de entorno** — crear `.env.local` en la raíz:
```
VITE_CRM_PIN=1234
VITE_CRM_PASSWORD=ramal2026
```
⚠️ Cambiar por valores reales antes de usar en producción.

**4. Agregar botón "Cerrar sesión"** en el sidebar del Layout:
```tsx
import { clearSession } from '@/components/layout/LoginScreen'
// ...
<button onClick={() => { clearSession(); window.location.reload() }}>
  <LogOut size={15} /> Salir
</button>
```

**5. Agregar animación shake** en `tailwind.config.js`:
```js
extend: {
  keyframes: {
    shake: {
      '0%, 100%': { transform: 'translateX(0)' },
      '20%': { transform: 'translateX(-6px)' },
      '40%': { transform: 'translateX(6px)' },
      '60%': { transform: 'translateX(-4px)' },
      '80%': { transform: 'translateX(4px)' },
    }
  },
  animation: {
    shake: 'shake 0.4s ease-in-out',
  }
}
```

---

## 2. Integrar KanbanPipeline

### Pasos exactos:

**1. Copiar el archivo**
```bash
cp KanbanPipeline.tsx src/components/modules/KanbanPipeline.tsx
```

**2. Agregar ruta en App.tsx**
```tsx
import KanbanPipeline from '@/components/modules/KanbanPipeline'
// ...
<Route path="pipeline" element={<KanbanPipeline />} />
```

**3. Agregar nav item en el Layout sidebar:**
```tsx
{ path: '/pipeline', label: 'Pipeline', icon: LayoutKanban }
```

**4. Agregar en el Dashboard como panel embebido** (opcional):
```tsx
import KanbanPipeline from '@/components/modules/KanbanPipeline'
// dentro del Dashboard, en la sección de pipeline:
<KanbanPipeline embedded />
```

**5. Verificar que el store tiene `updateConsulta`** — ya está en store.ts.

---

## 3. Actualizaciones al store.ts existente

El KanbanPipeline necesita que `consultas` en el store tenga los campos
`telefonoProspecto` y `nombreProspecto`. Verificar que el type `Consulta`
en schema.ts los incluya (ya están definidos).

---

## 4. Actualizar el schema para el campo pipeline

En `schema.ts`, el tipo `EstadoConsulta` ya tiene los 5 estados correctos:
```ts
export type EstadoConsulta =
  | 'nuevo' | 'cotizando' | 'negociando' | 'confirmado' | 'perdido'
```
No se necesita ningún cambio en el schema.

---

## Orden sugerido de implementación

1. Agregar `.env.local` con el PIN
2. Integrar `LoginScreen` en `App.tsx` con `AuthGuard`
3. Copiar `KanbanPipeline.tsx` a modules
4. Agregar ruta `/pipeline` en App.tsx
5. Agregar nav item en sidebar
6. Probar drag & drop y panel lateral
7. Embeber `<KanbanPipeline embedded />` en el Dashboard si querés verlo ahí también
