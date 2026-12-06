


//my Listings page: delete a listing with ajax, then remove its card from the page

const deleteButtons = document.querySelectorAll('.delete-btn');
const deleteError = document.getElementById('delete-error');
const deleteSuccess = document.getElementById('delete-success');

//shows one message and hides the other
const showMessage = (element, text) => {
    deleteError.hidden = true;
    deleteSuccess.hidden = true;
    element.textContent = text;
    element.hidden = false;
};

for (const button of deleteButtons) {
    button.addEventListener('click', async () => {
        const id = button.dataset.id;
        if (!confirm('Delete this listing? This cannot be undone.')) {
            return;
        }

        button.disabled = true;

        try {
            const response = await fetch(`/listings/${id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json' }
            });

            
            const data = await response.json();

            if (!response.ok) {
                showMessage(deleteError, data.error);
                button.disabled = false;
                return;
            }

            //take the card off the page and lower the number in its group heading
            const card = document.getElementById(`listing-${id}`);
            const countSpan = card.closest('.status-group').querySelector('.group-count');
            countSpan.textContent = Number(countSpan.textContent) - 1;

            card.remove();

            showMessage(deleteSuccess, 'Listing deleted.');
        } catch (e) {
            showMessage(deleteError, 'Could not delete the listing. Please try again.');
            button.disabled = false;
        }
    });
}