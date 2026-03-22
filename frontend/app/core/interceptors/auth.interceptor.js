angular.module('autoparts')
  .factory('AuthInterceptor', ['$q', '$injector', function($q, $injector) {
    return {
      request: function(config) {
        var token = localStorage.getItem('access_token');
        if (token) {
          config.headers = config.headers || {};
          config.headers['Authorization'] = 'Bearer ' + token;
        }
        return config;
      },
      responseError: function(rejection) {
        if (rejection.status === 401) {
          var AuthService = $injector.get('AuthService');
          var rt = localStorage.getItem('refresh_token');
          if (rt) {
            return AuthService.refreshToken().then(function() {
              var $http = $injector.get('$http');
              rejection.config.headers['Authorization'] = 'Bearer ' + localStorage.getItem('access_token');
              return $http(rejection.config);
            }).catch(function() {
              AuthService.logout();
              return $q.reject(rejection);
            });
          } else {
            AuthService.logout();
          }
        }
        return $q.reject(rejection);
      }
    };
  }])
  .config(['$httpProvider', function($httpProvider) {
    $httpProvider.interceptors.push('AuthInterceptor');
  }]);
