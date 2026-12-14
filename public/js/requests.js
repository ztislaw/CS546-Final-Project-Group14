// Purchase requests: submit, withdraw, reject and accept using AJAX

const requestForm = document.getElementById('request-form');
const withdrawButtons = document.querySelectorAll('.withdraw-btn');
const rejectButtons = document.querySelectorAll('.reject-btn');
const acceptButtons = document.querySelectorAll('.accept-btn');
const requestError = document.getElementById('request-error');
const requestSuccess = document.getElementById('request-success');

// Shows one message and hides the other
const showRequestMessage = (element, text) => {
    requestError.hidden = true;
    requestSuccess.hidden = true;
    element.textContent = text;
    element.hidden = false;
};

// Updates the request status and removes its action buttons
const updateRequestCard = (id, status) => {
    const card = document.getElementById(`request-${id}`);

    if (card) {
        card.dataset.status = status;
        card.querySelector('[data-request-status]').textContent = status;
        card.querySelector('.request-card-actions').remove();
    }
};

// Submits a new purchase request
if (requestForm) {
    const listingStatus = requestForm.dataset.status;
    const unavailableMessage = document.getElementById('request-unavailable');

    // Only displays the form if the listing is accepting requests
    if (listingStatus === 'Available' || listingStatus === 'Pending') {
        requestForm.hidden = false;
    } else {
        unavailableMessage.hidden = false;
    }

    requestForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const listingId = requestForm.dataset.listingId;
        const message = document.getElementById('message').value.trim();
        const pickupAvailability = document.getElementById('pickupAvailability').value.trim();
        const button = requestForm.querySelector('button[type="submit"]');

        if (!message || !pickupAvailability) {
            showRequestMessage(requestError, 'All fields are required.');
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch('/requests', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    listingId: listingId,
                    message: message,
                    pickupAvailability: pickupAvailability
                })
            });

            const data = await response.json();

            if (!response.ok) {
                showRequestMessage(requestError, data.error);
                button.disabled = false;
                return;
            }

            requestForm.reset();
            requestForm.hidden = true;

            const statusBadge = document.querySelector('.status-badge');

            if (statusBadge) {
                statusBadge.textContent = 'Pending';
            }

            updateProgressBar('Pending');

            showRequestMessage(requestSuccess, 'Purchase request submitted.');
        } catch (e) {
            showRequestMessage(requestError, 'Could not submit the request. Please try again.');
            button.disabled = false;
        }
    });
}

// Withdraws a pending purchase request
for (const button of withdrawButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;

        if (!confirm('Withdraw this purchase request?')) {
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/requests/${id}/withdraw`, {
                method: 'POST',
                headers: { Accept: 'application/json' }
            });

            const data = await response.json();

            if (!response.ok) {
                showRequestMessage(requestError, data.error);
                button.disabled = false;
                return;
            }

            updateRequestCard(id, data.request.status);

            showRequestMessage(requestSuccess, 'Purchase request withdrawn.');
        } catch (e) {
            showRequestMessage(requestError, 'Could not withdraw the request. Please try again.');
            button.disabled = false;
        }
    });
}

// Rejects a pending purchase request
for (const button of rejectButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;
        let rejectReason = prompt('Enter a reason for rejecting this request:');

        if (rejectReason === null) {
            return;
        }

        rejectReason = rejectReason.trim();

        if (!rejectReason || rejectReason.length > 500) {
            showRequestMessage(requestError, 'Enter a rejection reason between 1 and 500 characters.');
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/requests/${id}/reject`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    rejectReason: rejectReason
                })
            });

            const data = await response.json();

            if (!response.ok) {
                showRequestMessage(requestError, data.error);
                button.disabled = false;
                return;
            }

            updateRequestCard(id, data.request.status);

            const card = document.getElementById(`request-${id}`);
            const reason = document.createElement('p');

            reason.textContent = `Rejection Reason: ${rejectReason}`;
            card.querySelector('.request-card-body').appendChild(reason);

            // Updates the listing status if no pending requests remain
            const statuses = document.querySelectorAll('[data-request-status]');
            let hasPending = false;

            for (const status of statuses) {
                if (status.textContent === 'Pending') {
                    hasPending = true;
                }
            }

            if (!hasPending) {
                document.getElementById('listing-status').textContent = 'Available';
            }

            showRequestMessage(requestSuccess, 'Purchase request rejected.');
        } catch (e) {
            showRequestMessage(requestError, 'Could not reject the request. Please try again.');
            button.disabled = false;
        }
    });
}

// Accepts a request and updates the other pending requests
for (const button of acceptButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;

        if (!confirm('Accept this request? All other pending requests will be rejected.')) {
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/requests/${id}/accept`, {
                method: 'POST',
                headers: { Accept: 'application/json' }
            });

            const data = await response.json();

            if (!response.ok) {
                showRequestMessage(requestError, data.error);
                button.disabled = false;
                return;
            }

            updateRequestCard(id, 'Accepted');

            // Updates the other pending requests
            const cards = document.querySelectorAll('.request-card');

            for (const card of cards) {
                const status = card.querySelector('[data-request-status]');

                if (status.textContent === 'Pending') {
                    card.dataset.status = 'Rejected';
                    status.textContent = 'Rejected';

                    card.querySelector('.request-card-actions').remove();

                    const reason = document.createElement('p');
                    reason.textContent = 'Rejection Reason: Another buyer was selected';

                    card.querySelector('.request-card-body').appendChild(reason);
                }
            }

            document.getElementById('listing-status').textContent = 'Reserved';

            showRequestMessage(requestSuccess, 'Purchase request accepted. The listing is now reserved.');
        } catch (e) {
            showRequestMessage(requestError, 'Could not accept the request. Please try again.');
            button.disabled = false;
        }
    });
}

// Updates the listing status progress bar
const updateProgressBar = (status) => {
    const progressBar = document.querySelector('.status-progress');

    if (!progressBar) {
        return;
    }

    const statuses = ['Available', 'Pending', 'Reserved', 'Sold'];
    const currentIndex = statuses.indexOf(status);
    progressBar.dataset.status = status;

    const steps = progressBar.querySelectorAll('[data-step]');

    for (const step of steps) {
        const stepIndex = statuses.indexOf(step.dataset.step);

        if (stepIndex <= currentIndex) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    }
};

// Displays the progress bar when the page loads
const progressBar = document.querySelector('.status-progress');

if (progressBar) {
    updateProgressBar(progressBar.dataset.status);
}