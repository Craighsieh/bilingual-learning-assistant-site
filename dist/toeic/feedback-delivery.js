// Public form ID, intended for website forms. It grants no mailbox/archive access.
const endpoint = 'https://formspree.io/f/FORM_ID_PENDING';
export async function sendFeedback(payload, transport = fetch) {
    const controller = new AbortController();
    let timer;
    const deadline = new Promise((_resolve, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('Submission timed out')); }, 20000);
    });
    try {
        await Promise.race([(async () => {
                const response = await transport(endpoint, {
                    // Send only the source origin. Never send the current path/query in Referer.
                    method: 'POST', credentials: 'omit', referrerPolicy: 'origin',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify(payload), signal: controller.signal,
                });
                if (!response.ok)
                    throw new Error('Submission rejected');
                const result = await response.json();
                // Only the explicit acknowledgement counts as accepted.
                if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true)
                    throw new Error('Submission not acknowledged');
            })(), deadline]);
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
    }
}
