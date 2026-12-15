import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import '@mantine/core/styles/global.css'
import './global.css'
import { FlowerPage } from '@/pages/flower/page'
createRoot(document.getElementById('root')!).render(
  <MantineProvider forceColorScheme="dark">
    <FlowerPage />
  </MantineProvider>,
)
