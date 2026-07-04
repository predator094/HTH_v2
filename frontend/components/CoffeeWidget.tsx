'use client'

import { useState } from 'react'
import { createDonationOrder, verifyDonation, RazorpayHandlerResponse } from '../lib/api'

const TIERS = [50, 100, 250]

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

type Status = 'idle' | 'loading' | 'thanks' | 'error'

const S = (o: Record<string, unknown>) => o as React.CSSProperties

export default function CoffeeWidget() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  const donate = async (amount: number) => {
    setError(null)
    if (!window.Razorpay) {
      setStatus('error')
      setError('Payment is still loading — give it a second and try again.')
      return
    }

    setStatus('loading')
    try {
      const order = await createDonationOrder(amount)

      const rzp = new window.Razorpay({
        key: order.key,
        amount: order.amount,
        currency: 'INR',
        order_id: order.order_id,
        name: 'Myobu',
        description: `₹${amount} tip · thank you 🦊`,
        theme: { color: '#7a8b5a' },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            await verifyDonation(response)
            setStatus('thanks')
          } catch {
            setStatus('error')
            setError('Payment went through but we couldn’t confirm it. It’ll reconcile shortly.')
          }
        },
        modal: {
          ondismiss: () => setStatus('idle'),
        },
      })
      rzp.open()
    } catch {
      setStatus('error')
      setError('Couldn’t start the payment. Please try again.')
    }
  }

  if (status === 'thanks') {
    return (
      <p style={{ margin: 0, fontFamily: "'Fredoka',sans-serif", fontWeight: 600, fontSize: '15px', color: 'var(--ink)' }}>
        Thank you for the coffee 🦊☕
      </p>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
        {TIERS.map((amt) => (
          <button
            key={amt}
            onClick={() => donate(amt)}
            disabled={status === 'loading'}
            style={S({
              border: 'none',
              cursor: status === 'loading' ? 'default' : 'pointer',
              fontFamily: "'Fredoka',sans-serif",
              fontWeight: 600,
              fontSize: '14.5px',
              color: '#fff',
              background: 'linear-gradient(150deg,#7a8b5a,#5e7045)',
              borderRadius: '13px',
              padding: '10px 22px',
              opacity: status === 'loading' ? 0.6 : 1,
              boxShadow: '0 8px 18px -8px rgba(94,112,69,.5)',
            })}
          >
            ₹{amt}
          </button>
        ))}
      </div>
      {error && (
        <p style={{ margin: 0, fontSize: '12.5px', color: '#c05050', textAlign: 'center' }}>{error}</p>
      )}
    </div>
  )
}
