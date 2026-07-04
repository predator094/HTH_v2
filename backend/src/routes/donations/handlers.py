from uuid import uuid4

import razorpay
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ...config import settings
from ...db import get_db
from ...models import Donation
from ...rate_limit import limiter
from ...schemas import DonationOrderResponse, DonationRequest, DonationVerifyRequest
from .router import router, webhook_router

# Tiers accepted from the client, in rupees. Never trust a client-supplied amount —
# only these exact values can create an order.
ALLOWED_AMOUNTS = {50, 100, 250}

client = razorpay.Client(
    auth=(settings.razorpay_key_id, settings.razorpay_key_secret)
)


def _mark_paid(db: Session, order_id: str, payment_id: str | None) -> None:
    """Idempotently flip a donation to 'paid'. Safe to call from both verify and webhook."""
    donation = db.query(Donation).filter(Donation.order_id == order_id).first()
    if donation is None or donation.status == "paid":
        return
    donation.status = "paid"
    if payment_id:
        donation.payment_id = payment_id
    db.commit()


@router.post("/order", response_model=DonationOrderResponse)
@limiter.limit(settings.rate_limit_donation)
async def create_donation_order(
    request: Request,
    payload: DonationRequest,
    db: Session = Depends(get_db),
):
    if payload.amount not in ALLOWED_AMOUNTS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid amount")

    amount_paise = payload.amount * 100
    order = client.order.create(
        {
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"coffee-{uuid4().hex}",  # Razorpay caps receipt at 40 chars
            "notes": {"name": payload.name or "", "message": payload.message or ""},
        }
    )

    db.add(
        Donation(
            id=str(uuid4()),
            order_id=order["id"],
            amount=amount_paise,
            name=payload.name,
            message=payload.message,
            status="created",
        )
    )
    db.commit()

    return DonationOrderResponse(
        order_id=order["id"],
        amount=amount_paise,
        key=settings.razorpay_key_id,
    )


@router.post("/verify")
@limiter.limit(settings.rate_limit_donation)
async def verify_donation(
    request: Request,
    payload: DonationVerifyRequest,
    db: Session = Depends(get_db),
):
    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": payload.razorpay_order_id,
                "razorpay_payment_id": payload.razorpay_payment_id,
                "razorpay_signature": payload.razorpay_signature,
            }
        )
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")

    _mark_paid(db, payload.razorpay_order_id, payload.razorpay_payment_id)
    return {"status": "ok"}


@webhook_router.post("/razorpay")
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    try:
        client.utility.verify_webhook_signature(
            body.decode(), signature, settings.razorpay_webhook_secret
        )
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")

    event = await request.json()
    if event.get("event") == "payment.captured":
        entity = event["payload"]["payment"]["entity"]
        _mark_paid(db, entity["order_id"], entity.get("id"))

    return {"status": "ok"}
