import React from 'react'

interface StatCardProps {
  titre: string
  valeur: string | number
  sousTitre?: React.ReactNode
}

export default function StatCard({ titre, valeur, sousTitre }: StatCardProps) {
  return (
    <div className="carte-p">
      <div className="text-sm font-medium text-gray-400">{titre}</div>
      <div className="mt-1 text-3xl font-bold tracking-tight">{valeur}</div>
      {sousTitre && <div className="mt-1 text-xs text-gray-500">{sousTitre}</div>}
    </div>
  )
}
