import { motion } from 'motion/react'
import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { LoadingState } from '../StatusStates'

// fades/slides each page in; MotionConfig in main.jsx turns this off for reduced-motion users.
// Suspense covers the lazily loaded staff pages while their code downloads.
export default function PageTransition({ context }) {
  const { pathname } = useLocation()
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Suspense fallback={<LoadingState />}>
        <Outlet context={context} />
      </Suspense>
    </motion.div>
  )
}
