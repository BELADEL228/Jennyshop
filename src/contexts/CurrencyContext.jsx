import React, { createContext, useContext, useState, useEffect } from 'react'

const CurrencyContext = createContext()

// Taux de change (1 unité de devise étrangère = ? FCFA)
const EXCHANGE_RATES = {
  USD: 600,      // 1 USD = 600 FCFA
  EUR: 655.957,  // 1 EUR = 655,957 FCFA (taux fixe avec le franc CFA)
  XOF: 1
}

export const useCurrency = () => {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider')
  return context
}

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState(() => {
    return localStorage.getItem('preferredCurrency') || 'XOF'
  })

  useEffect(() => {
    localStorage.setItem('preferredCurrency', currency)
  }, [currency])

  const convertPrice = (amountInXOF) => {
    if (currency === 'XOF') return amountInXOF
    return amountInXOF / EXCHANGE_RATES[currency]
  }

  const formatPrice = (amountInXOF) => {
    const converted = convertPrice(amountInXOF)
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(converted)
    }
    if (currency === 'EUR') {
      return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(converted)
    }
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(converted)
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, convertPrice, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  )
}