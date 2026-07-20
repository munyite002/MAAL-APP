export  const generateXref = () => {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substr(2, 9).toUpperCase();
        return `TX${timestamp}${random}`;
    };