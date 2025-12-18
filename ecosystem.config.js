module.exports = {
    apps: [
        {
            name: 'auction-server',
            script: './server.js',
            cwd: './server',
            instances: 'max',
            exec_mode: 'cluster',
            env: {
                NODE_ENV: 'development'
            },
            env_production: {
                NODE_ENV: 'production'
            },
            // Logging
            log_file: './logs/combined.log',
            out_file: './logs/out.log',
            error_file: './logs/error.log',
            merge_logs: true,
            log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

            // Process management
            max_memory_restart: '500M',
            min_uptime: '5s',
            max_restarts: 10,
            restart_delay: 4000,

            // Graceful shutdown
            kill_timeout: 5000,
            wait_ready: true,
            listen_timeout: 10000,

            // Watch (development only)
            watch: false,
            ignore_watch: ['node_modules', 'logs']
        }
    ]
};
