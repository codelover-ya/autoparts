angular.module('autoparts')
  .constant('API_BASE', '/api/v1')

  .service('ApiService', ['$http', 'API_BASE', function($http, API_BASE) {
    var self = this;

    self.get = function(path, params) {
      return $http.get(API_BASE + path, { params: params });
    };
    self.post = function(path, data) {
      return $http.post(API_BASE + path, data);
    };
    self.put = function(path, data) {
      return $http.put(API_BASE + path, data);
    };
    self.patch = function(path, data) {
      return $http.patch(API_BASE + path, data);
    };
    self.delete = function(path) {
      return $http.delete(API_BASE + path);
    };
  }]);
