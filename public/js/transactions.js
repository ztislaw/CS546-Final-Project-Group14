// Transaction history: tabs, status filter, complete and cancel using AJAX
const buyingButton = document.getElementById('buying-btn');
const sellingButton = document.getElementById('selling-btn');
const buyingSection = document.getElementById('buying-section');
const sellingSection = document.getElementById('selling-section');
const statusFilter = document.getElementById('status-filter');
const completeButtons = document.querySelectorAll('.complete-btn');
const cancelButtons = document.querySelectorAll('.cancel-btn');
const transactionError = document.getElementById('transaction-error');
const transactionSuccess = document.getElementById('transaction-success');

// Shows one message and hides the other
const showTransactionMessage = (element, text) => {
    transactionError.hidden = true;
    transactionSuccess.hidden = true;
    element.textContent = text;
    element.hidden = false;
};

// Filters transactions based on the selected status
const filterTransactions = () => {
    const selectedStatus = statusFilter.value;
    const cards = document.querySelectorAll('.transaction-card');

    for (const card of cards) {
        if (selectedStatus === 'All' || card.dataset.status === selectedStatus) {
            card.hidden = false;
        } else {
            card.hidden = true;
        }
    }
};

// Displays the buying section
buyingButton.addEventListener('click', () => {
    buyingSection.hidden = false;
    sellingSection.hidden = true;

    buyingButton.classList.remove('btn-secondary');
    sellingButton.classList.add('btn-secondary');

    filterTransactions();
});

// Displays the selling section
sellingButton.addEventListener('click', () => {
    buyingSection.hidden = true;
    sellingSection.hidden = false;

    buyingButton.classList.add('btn-secondary');
    sellingButton.classList.remove('btn-secondary');

    filterTransactions();
});

// Filters transactions when the selected status changes
statusFilter.addEventListener('change', filterTransactions);

// Updates the transaction card after an action
const updateTransactionCard = (id, transaction) => {
    const card = document.getElementById(`transaction-${id}`);

    card.dataset.status = transaction.status;
    card.querySelector('[data-transaction-status]').textContent = transaction.status;
    card.querySelector('.transaction-card-actions').remove();

    const date = document.createElement('p');
    date.classList.add('listing-meta');

    if (transaction.status === 'Completed') {
        date.textContent = `Completed: ${new Date(transaction.completedAt).toLocaleDateString()}`;
    } else if (transaction.status === 'Canceled') {
        date.textContent = `Canceled: ${new Date(transaction.canceledAt).toLocaleDateString()}`;
    }

    card.querySelector('.transaction-card-body').appendChild(date);

    filterTransactions();
};

// Completes a reserved transaction
for (const button of completeButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;

        if (!confirm('Complete this sale? This cannot be undone.')) {
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/transactions/${id}/complete`, {
                method: 'POST',
                headers: { Accept: 'application/json' }
            });

            const data = await response.json();

            if (!response.ok) {
                showTransactionMessage(transactionError, data.error);
                button.disabled = false;
                return;
            }

            updateTransactionCard(id, data.transaction);

            showTransactionMessage(transactionSuccess, 'Sale completed.');
        } catch (e) {
            showTransactionMessage(transactionError, 'Could not complete the sale. Please try again.');
            button.disabled = false;
        }
    });
}

// Cancels a reserved transaction
for (const button of cancelButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;

        if (!confirm('Cancel this reservation?')) {
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/transactions/${id}/cancel`, {
                method: 'POST',
                headers: { Accept: 'application/json' }
            });

            const data = await response.json();

            if (!response.ok) {
                showTransactionMessage(transactionError, data.error);
                button.disabled = false;
                return;
            }

            updateTransactionCard(id, data.transaction);

            showTransactionMessage(transactionSuccess, 'Reservation canceled.');
        } catch (e) {
            showTransactionMessage(transactionError, 'Could not cancel the reservation. Please try again.');
            button.disabled = false;
        }
    });
}