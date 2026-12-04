import { createContext } from 'react'
import type { DocumentId } from '../../types/scenario'

/** The document being read, so every sentence knows where it was pinned from. */
export const PinDocumentContext = createContext<DocumentId>('')
