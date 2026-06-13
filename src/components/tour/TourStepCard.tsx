import { AnimatePresence, motion } from 'framer-motion'

type TourStepCardProps = {
  /** Stable key so content cross-fades when the step changes. */
  stepId: string
  eyebrow: string
  title: string
  body: string
}

/**
 * The text portion of the tour card: a small eyebrow (step counter), title and
 * a concise explanation. Content cross-fades between steps.
 */
export function TourStepCard({ stepId, eyebrow, title, body }: TourStepCardProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={stepId}
        className="tour-card-text"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="tour-eyebrow">
          <span className="tour-dot" />
          {eyebrow}
        </p>
        <h2 className="tour-title">{title}</h2>
        <p className="tour-body">{body}</p>
      </motion.div>
    </AnimatePresence>
  )
}
