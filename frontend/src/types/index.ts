export interface User {
  id: number
  username: string
  email: string
  first_name?: string
  last_name?: string
  est_superuser?: boolean
}

export type ProfileUpdate = Pick<User, 'username' | 'first_name' | 'last_name'>

export interface Camera {
  id: number
  nom: string
  description?: string
  ligne_x1?: number
  ligne_y1?: number
  ligne_x2?: number
  ligne_y2?: number
  sens_1?: string
  sens_2?: string
  cree_le?: string
}

export type StatutVideo = 'en_attente' | 'en_cours' | 'terminee' | 'erreur'

export interface VideoItem {
  id: number
  camera?: number
  camera_nom?: string
  fichier: string | { name: string }
  statut: StatutVideo
  message_erreur?: string
  largeur?: number
  hauteur?: number
  nb_vehicules_detectes?: number
  detections_par_type?: Record<string, number>
  cree_le?: string
  traite_le?: string
  date_debut?: string
}

export interface Passage {
  id: number
  video: number
  temps_s: number
  id_vehicule: number
  type: 'voiture' | 'moto' | 'bus' | 'camion' | string
  sens: string
  cree_le?: string
}

export interface EchantillonTrafic {
  temps_s: number
  vehicules_visibles: number
  vitesse_moyenne_kmh: number | null
  densite_vehicules_km: number | null
  duree_ralenti_s: number | null
}

export interface AnalyseCongestion {
  calibration_configuree: boolean
  seuil_ralenti_kmh: number
  echantillons: EchantillonTrafic[]
  vitesse_moyenne_kmh: number | null
  densite_vehicules_km: number | null
  duree_ralenti_s: number | null
}

export interface JourStat {
  date: string
  total: number
  voiture: number
  moto: number
  bus: number
  camion: number
}

export interface TypeCount {
  type: string
  nombre: number
}

export interface SensCount {
  sens: string
  nombre: number
}

export interface StatistiquesData {
  video_source_presente?: boolean
  message?: string
  analyse_terminee?: boolean
  analyse_en_cours?: boolean
  resultats_disponibles?: boolean
  total: number
  aujourd_hui: number
  par_type: TypeCount[]
  par_sens?: SensCount[]
  par_jour: JourStat[]
  total_detectes: number
  aujourd_hui_detectes: number
  par_type_detectes: TypeCount[]
}

export interface MediaVariante {
  variante: 'source' | 'annotee'
  url: string
  fichier: string
  taille_octets?: number
  fps?: number
  duree_s?: number
  nb_images?: number
  largeur?: number
  hauteur?: number
}

export interface MediasResponse {
  video_source_presente?: boolean
  analyse_effectuee?: boolean
  message_source?: string
  message_analyse?: string
  variantes: MediaVariante[]
  pas_echantillonnage: number
}
