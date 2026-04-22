import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

export const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      setSubmitted(true)
      toast.success('Email de réinitialisation envoyé !')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-green-100 text-green-800 p-4 rounded-lg mb-4">✅ Email envoyé !</div>
          <p className="text-gray-700 dark:text-gray-300 mb-4">Un lien de réinitialisation a été envoyé à <strong>{email}</strong>.</p>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Cliquez sur le lien dans l'email pour choisir un nouveau mot de passe.</p>
          <Link to="/login" className="inline-block bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700">Retour à la connexion</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="text-3xl font-extrabold text-center text-gray-900 dark:text-white">Mot de passe oublié</h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">Saisissez votre email, nous vous enverrons un lien pour le réinitialiser.</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-800" placeholder="Votre adresse email" />
          </div>
          <button type="submit" disabled={loading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50">
            {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
          </button>
          <div className="text-sm text-center">
            <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">Retour à la connexion</Link>
          </div>
        </form>
      </div>
    </div>
  )
}