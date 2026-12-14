import type { ProductionService } from '../app/layanan/services'
import type { PriceCategory } from '../app/harga/packages'
import type { WorkSample } from '../app/contoh-foto-video/samples'

export type SelectedWorkItem = {
  id: string
  num: string
  type: string
  title: string
  src: string
  alt: string
}

export type SocialPostItem = {
  shortcode: string
  image: string
  video?: string
  alt: string
  caption: string
}

export type AboutPrinciple = {
  title: string
  description: string
}

export type HeroContent = {
  eyebrow: string
  titleLead: string
  titleAccent: string
  titleTail: string
  description: string
  primaryCtaLabel: string
  secondaryCtaLabel?: string
  backgroundImage?: string
  marqueeItems: string[]
}

export type AboutContent = {
  eyebrow: string
  titleLineOne: string
  titleLineTwo: string
  intro: string
  linkLabel?: string
  principles: AboutPrinciple[]
}

export type CtaBandContent = {
  eyebrow: string
  headingPrefix: string
  headingEmphasis: string
  description: string
  buttonLabel: string
  backgroundImage?: string
}

export type ContactSettings = {
  whatsappNumber: string
  instagramHandle: string
  instagramUrl: string
  locationLabel?: string
  copyrightText?: string
  logoUrl?: string
}

export type CmsContent = {
  updatedAt: string | null
  contact: ContactSettings
  hero: HeroContent
  about: AboutContent
  ctaBand: CtaBandContent
  works: SelectedWorkItem[]
  services: ProductionService[]
  priceCategories: PriceCategory[]
  workSamples: WorkSample[]
  socialGallery: SocialPostItem[]
}

export type StudioMediaAsset = {
  url: string
  name: string
  folder: string
  kind: 'image' | 'video'
  source?: 'supabase' | 'local'
  deletable?: boolean
}
