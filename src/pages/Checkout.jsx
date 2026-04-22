import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../hooks/useAuth'
import { useSettings } from '../hooks/useSettings'
import { usePrice } from '../hooks/usePrice'
import { useCurrency } from '../contexts/CurrencyContext'
import { ordersApi } from '../services/api/orders'
import { PayPalButton } from '../components/checkout/PayPalButton'
import { 
  BanknotesIcon,
  CheckCircleIcon,
  ShoppingBagIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

const checkoutSchema = z.object({
  firstName: z.string().min(2, 'Prénom requis'),
  lastName: z.string().min(2, 'Nom requis'),
  email: z.string().email('Email invalide'),
  phone: z.string().min(8, 'Téléphone requis'),
  address: z.string().min(5, 'Adresse requise'),
  city: z.string().min(2, 'Ville requise'),
  deliveryNotes: z.string().optional(),
})

export const Checkout = () => {
  const navigate = useNavigate()
  const { cart, clearCart } = useCart()
  const { user } = useAuth()
  const { settings } = useSettings()
  const formatPrice = usePrice()
  const { currency } = useCurrency()
  const [loading, setLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: user?.email || '',
    }
  })

  const calculateTotals = () => {
    const subtotal = cart.total
    const shippingCost = settings?.shipping_cost || 2000
    const freeShippingThreshold = settings?.free_shipping_threshold || 50000
    const taxRate = settings?.tax_rate || 18
    
    const shipping = subtotal > freeShippingThreshold ? 0 : shippingCost
    const tax = Math.round(subtotal * taxRate / 100)
    const total = subtotal + shipping + tax
    
    return { 
      subtotal, 
      shipping, 
      tax, 
      total,
      taxRate,
      freeShippingThreshold,
      shippingCost
    }
  }

  const createOrderInDatabase = async (data, paymentResult = null) => {
    const { subtotal, shipping, tax, total } = calculateTotals()
    const orderData = {
      user_id: user?.id,
      items: cart.items,
      subtotal,
      shipping,
      tax,
      total,
      shipping_address: {
        firstName: data.firstName,
        lastName: data.lastName,
        address: data.address,
        city: data.city,
        phone: data.phone,
        deliveryNotes: data.deliveryNotes
      },
      payment_method: paymentMethod,
      payment_status: paymentResult ? 'paid' : 'pending',
      status: paymentResult ? 'processing' : 'pending',
      transaction_id: paymentResult?.id || null
    }
    return await ordersApi.create(orderData)
  }

  const handleCashOnDelivery = async (data) => {
    const order = await createOrderInDatabase(data)
    clearCart()
    toast.success('Commande confirmée avec succès!')
    navigate(`/orders/success/${order.id}`)
  }

  const handlePayPalSuccess = async (data, captureData) => {
    setLoading(true)
    try {
      // Après paiement PayPal réussi, on crée la commande avec statut payé
      const order = await createOrderInDatabase(data, { id: captureData.id })
      clearCart()
      toast.success('Paiement PayPal réussi ! Commande confirmée.')
      navigate(`/orders/success/${order.id}`)
    } catch (error) {
      console.error('Erreur création commande:', error)
      toast.error('Erreur lors de la finalisation de la commande')
    } finally {
      setLoading(false)
    }
  }

  const handlePayPalError = (err) => {
    toast.error('Erreur PayPal : ' + err.message)
  }

  const onSubmit = async (data) => {
    if (paymentMethod === 'cash_on_delivery') {
      await handleCashOnDelivery(data)
    }
    // PayPal est géré par le composant PayPalButton, pas par ce submit
  }

  const { total, taxRate, freeShippingThreshold, subtotal, shipping, tax } = calculateTotals()

  // PayPal accepte EUR et USD. Si la devise n'est pas supportée, on désactive PayPal
  const paypalSupported = currency === 'EUR' || currency === 'USD'
  const paypalCurrency = paypalSupported ? currency : 'EUR' // fallback

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Finaliser la commande</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Formulaire */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Informations de livraison</h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prénom</label>
                  <input
                    {...register('firstName')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  />
                  {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nom</label>
                  <input
                    {...register('lastName')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  />
                  {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                  <input
                    {...register('email')}
                    type="email"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  />
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Téléphone</label>
                  <input
                    {...register('phone')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                    placeholder="90 00 00 00"
                  />
                  {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Adresse</label>
                  <input
                    {...register('address')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  />
                  {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ville</label>
                  <input
                    {...register('city')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                  />
                  {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Instructions (optionnel)</label>
                  <input
                    {...register('deliveryNotes')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Heure de livraison, etc."
                  />
                </div>
              </div>

              {/* Choix du mode de paiement */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Mode de paiement</h3>
                <div className="space-y-3">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash_on_delivery"
                      checked={paymentMethod === 'cash_on_delivery'}
                      onChange={() => setPaymentMethod('cash_on_delivery')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                    />
                    <BanknotesIcon className="h-5 w-5 text-gray-500" />
                    <span className="text-gray-700 dark:text-gray-300">Paiement à la livraison (espèces)</span>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="paypal"
                      checked={paymentMethod === 'paypal'}
                      onChange={() => setPaymentMethod('paypal')}
                      disabled={!paypalSupported}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 disabled:opacity-50"
                    />
                    <CreditCardIcon className="h-5 w-5 text-gray-500" />
                    <span className="text-gray-700 dark:text-gray-300">
                      PayPal (carte bancaire, compte PayPal)
                      {!paypalSupported && <span className="text-xs text-red-500 ml-2">(non disponible pour cette devise)</span>}
                    </span>
                  </label>
                </div>
              </div>

              {/* Affichage conditionnel du bouton PayPal */}
              {paymentMethod === 'paypal' && paypalSupported && (
                <div className="mt-4">
                  <PayPalButton
                    amount={total / 100} // PayPal attend le montant en unités décimales (ex: 50.00)
                    currency={paypalCurrency}
                    onSuccess={(captureData) => {
                      // captureData contient les infos de la transaction PayPal
                      // On doit récupérer les données du formulaire pour créer la commande
                      const formData = {
                        firstName: document.querySelector('input[name="firstName"]').value,
                        lastName: document.querySelector('input[name="lastName"]').value,
                        email: document.querySelector('input[name="email"]').value,
                        phone: document.querySelector('input[name="phone"]').value,
                        address: document.querySelector('input[name="address"]').value,
                        city: document.querySelector('input[name="city"]').value,
                        deliveryNotes: document.querySelector('input[name="deliveryNotes"]').value,
                      };
                      handlePayPalSuccess(formData, captureData);
                    }}
                    onError={handlePayPalError}
                  />
                </div>
              )}

              {/* Bouton de validation pour le paiement à la livraison */}
              {paymentMethod === 'cash_on_delivery' && (
                <button
                  type="submit"
                  disabled={loading || cart.items.length === 0}
                  className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 disabled:bg-primary-300 transition-colors mt-4"
                >
                  {loading ? 'Traitement en cours...' : `Confirmer la commande (${formatPrice(total)})`}
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Résumé de la commande */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-20 border border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Récapitulatif</h2>
            
            <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
                    <p className="text-gray-500 dark:text-gray-400">x {item.quantity}</p>
                  </div>
                  <span className="text-gray-900 dark:text-white">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Sous-total</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Livraison</span>
                {shipping === 0 ? (
                  <span className="text-green-600">Gratuite</span>
                ) : (
                  <span>{formatPrice(shipping)}</span>
                )}
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>TVA ({taxRate}%)</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                <div className="flex justify-between font-bold text-lg">
                  <span className="text-gray-900 dark:text-white">Total</span>
                  <span className="text-primary-600">{formatPrice(total)}</span>
                </div>
              </div>
            </div>

            {subtotal < freeShippingThreshold && (
              <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-sm">
                <p className="text-yellow-800 dark:text-yellow-200">
                  💡 Plus que {formatPrice(freeShippingThreshold - subtotal)} d'achat pour la livraison gratuite !
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}