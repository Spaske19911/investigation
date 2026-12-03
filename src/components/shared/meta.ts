import {
  Banknote,
  Clock,
  Fingerprint,
  Mail,
  MapPin,
  MessageSquareQuote,
  Microscope,
  Phone,
  Receipt,
  ShieldAlert,
  Siren,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import type { ClueCategory, DocumentKind } from '../../types/scenario'

export const DOCUMENT_ICONS: Record<DocumentKind, LucideIcon> = {
  'police-report': Siren,
  transcript: MessageSquareQuote,
  'phone-log': Phone,
  receipt: Receipt,
  letter: Mail,
  forensic: Microscope,
}

export interface CategoryStyle {
  label: string
  icon: LucideIcon
  /** Card header band */
  band: string
  /** Small text accent */
  text: string
}

export const CATEGORY_STYLES: Record<ClueCategory, CategoryStyle> = {
  time: { label: 'Time', icon: Clock, band: 'bg-amber-700', text: 'text-amber-800' },
  evidence: { label: 'Evidence', icon: Fingerprint, band: 'bg-slate-600', text: 'text-slate-700' },
  alibi: { label: 'Alibi', icon: ShieldAlert, band: 'bg-sky-800', text: 'text-sky-900' },
  statement: { label: 'Statement', icon: MessageSquareQuote, band: 'bg-violet-800', text: 'text-violet-900' },
  location: { label: 'Location', icon: MapPin, band: 'bg-emerald-800', text: 'text-emerald-900' },
  motive: { label: 'Motive', icon: Banknote, band: 'bg-red-800', text: 'text-red-900' },
  person: { label: 'Person', icon: UserRound, band: 'bg-stone-600', text: 'text-stone-700' },
}
