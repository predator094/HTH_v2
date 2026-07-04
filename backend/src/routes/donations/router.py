from fastapi import APIRouter

router = APIRouter(prefix="/api/donations", tags=["donations"])

# Razorpay webhook — server-to-server, kept off the /api/donations prefix so its
# path matches whatever is configured in the Razorpay dashboard.
webhook_router = APIRouter(prefix="/api/webhooks", tags=["donations"])
