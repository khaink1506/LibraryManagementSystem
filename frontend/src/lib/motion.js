// staggered list: <motion.ul variants={listVariants} initial="hidden" animate="show"> + <motion.li variants={itemVariants}>
export const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
}

export const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
}
