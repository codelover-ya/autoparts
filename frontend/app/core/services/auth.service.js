angular.module('autoparts')
  .service('AuthService', ['$http', '$state', 'API_BASE', function($http, $state, API_BASE) {
    var self = this;

    self.currentUser = null;
    self.token = localStorage.getItem('access_token');

    // Restore user from token payload
    if (self.token) {
      try {
        var payload = JSON.parse(atob(self.token.split('.')[1]));
        self.currentUser = { id: payload.sub, roles: payload.roles || [] };
      } catch(e) { self.token = null; }
    }

    self.isLoggedIn = function() {
      return !!self.token;
    };

    self.isAdmin = function() {
      return self.currentUser && self.currentUser.roles &&
        self.currentUser.roles.indexOf('admin') !== -1;
    };

    self.login = function(email, password) {
      return $http.post(API_BASE + '/auth/login', { email: email, password: password })
        .then(function(resp) {
          self.token = resp.data.access_token;
          localStorage.setItem('access_token', self.token);
          localStorage.setItem('refresh_token', resp.data.refresh_token);
          var payload = JSON.parse(atob(self.token.split('.')[1]));
          self.currentUser = { id: payload.sub, roles: payload.roles || [] };
          return self.fetchMe();
        });
    };

    self.fetchMe = function() {
      return $http.get(API_BASE + '/auth/me').then(function(resp) {
        self.currentUser = resp.data;
        self.currentUser.roles = resp.data.roles ? resp.data.roles.map(function(r){ return r.name; }) : [];
        return resp.data;
      });
    };

    self.register = function(data) {
      return $http.post(API_BASE + '/auth/register', data);
    };

    self.logout = function() {
      var rt = localStorage.getItem('refresh_token');
      if (rt) {
        $http.post(API_BASE + '/auth/logout', { refresh_token: rt }).catch(angular.noop);
      }
      self.token = null;
      self.currentUser = null;
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      $state.go('home');
    };

    self.refreshToken = function() {
      var rt = localStorage.getItem('refresh_token');
      if (!rt) return Promise.reject('no refresh token');
      return $http.post(API_BASE + '/auth/refresh', { refresh_token: rt })
        .then(function(resp) {
          self.token = resp.data.access_token;
          localStorage.setItem('access_token', self.token);
          localStorage.setItem('refresh_token', resp.data.refresh_token);
          return resp.data.access_token;
        });
    };

    // Load full user info on startup
    if (self.token) {
      self.fetchMe().catch(function() { self.logout(); });
    }
  }]);
