/**
 * Animation variants for Framer Motion following CLAUDE.md specifications
 * All animations are subtle and purposeful, respecting reduced motion preferences
 */

import type { Variants } from 'framer-motion'

// Fade in animation for content appearance
export const fadeIn: Variants = {
  initial: {
    opacity: 0,
    y: 20,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut',
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: 0.3,
      ease: 'easeIn',
    },
  },
}

// Stagger animation for lists and card grids
export const stagger: Variants = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
}

// Scale animation for interactive elements
export const scale: Variants = {
  initial: {
    scale: 0.95,
    opacity: 0,
  },
  animate: {
    scale: 1,
    opacity: 1,
    transition: {
      duration: 0.3,
      ease: 'easeOut',
    },
  },
  whileHover: {
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: 'easeOut',
    },
  },
  whileTap: {
    scale: 0.98,
    transition: {
      duration: 0.1,
      ease: 'easeOut',
    },
  },
}

// Slide in from right for sidebar/modal content
export const slideInRight: Variants = {
  initial: {
    x: 100,
    opacity: 0,
  },
  animate: {
    x: 0,
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: 'easeOut',
    },
  },
  exit: {
    x: 100,
    opacity: 0,
    transition: {
      duration: 0.3,
      ease: 'easeIn',
    },
  },
}

// Slide in from left for navigation
export const slideInLeft: Variants = {
  initial: {
    x: -100,
    opacity: 0,
  },
  animate: {
    x: 0,
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: 'easeOut',
    },
  },
  exit: {
    x: -100,
    opacity: 0,
    transition: {
      duration: 0.3,
      ease: 'easeIn',
    },
  },
}

// Weather card hover effect
export const weatherCardHover: Variants = {
  initial: {
    y: 0,
    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.05)',
  },
  whileHover: {
    y: -4,
    boxShadow: '0 12px 40px 0 rgba(0, 0, 0, 0.08)',
    transition: {
      duration: 0.3,
      ease: 'easeOut',
    },
  },
}

// Loading pulse animation
export const pulse: Variants = {
  animate: {
    opacity: [1, 0.6, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
}

// Chart data animation
export const chartLine: Variants = {
  initial: {
    pathLength: 0,
    opacity: 0,
  },
  animate: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: {
        duration: 1.5,
        ease: 'easeInOut',
      },
      opacity: {
        duration: 0.5,
        ease: 'easeOut',
      },
    },
  },
}

// Modal/overlay backdrop animation
export const backdrop: Variants = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: {
      duration: 0.3,
      ease: 'easeOut',
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.2,
      ease: 'easeIn',
    },
  },
}

// Temperature indicator animation
export const temperatureBounce: Variants = {
  animate: {
    y: [0, -2, 0],
    transition: {
      duration: 2,
      repeat: Infinity,
      repeatType: 'reverse',
      ease: 'easeInOut',
    },
  },
}

/**
 * Utility function to disable animations when user prefers reduced motion
 */
export const getAnimationProps = (variants: Variants, respectMotion = true) => {
  if (respectMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return {
      initial: false,
      animate: false,
      exit: false,
      whileHover: false,
      whileTap: false,
      variants: undefined,
    }
  }

  return {
    variants,
    initial: 'initial',
    animate: 'animate',
    exit: 'exit',
  }
}
