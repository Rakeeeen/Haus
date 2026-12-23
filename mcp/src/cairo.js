// An online server's clock is UTC; Haus's days are Cairo's. Imported before everything that reads a date.
process.env.TZ = 'Africa/Cairo';
