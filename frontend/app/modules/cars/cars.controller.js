angular.module('autoparts')

  // Страница: Подбор по авто (выбор марки)
  .controller('CarSelectorController', ['$scope', '$state', '$http',
    function($scope, $state, $http) {
      $scope.loading     = true;
      $scope.allBrands   = [];
      $scope.brandSearch = '';

      $http.get('/api/v1/car-brands').then(function(r) {
        $scope.allBrands = (r.data || []).filter(function(b) { return b.is_active !== false; });
        $scope.loading   = false;
      }).catch(function() { $scope.loading = false; });

      $scope.goToBrand = function(brand) {
        $state.go('car-brand', { brandId: brand.id });
      };
    }
  ])

  // Страница: Модели марки
  .controller('CarBrandController', ['$scope', '$stateParams', '$state', '$http',
    function($scope, $stateParams, $state, $http) {
      $scope.carBrand = null;
      $scope.models = [];
      $scope.selectedModel = null;
      $scope.loading = true;

      var brandId = $stateParams.brandId;

      $http.get('/api/v1/car-brands').then(function(r) {
        $scope.carBrand = (r.data || []).find(function(b) { return b.id == brandId; });
      });

      $http.get('/api/v1/car-models', { params: { car_brand_id: brandId } }).then(function(r) {
        $scope.models = (r.data || []).sort(function(a, b) { return a.name.localeCompare(b.name); });
        if ($scope.models.length > 0) $scope.selectModel($scope.models[0]);
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      $scope.selectModel = function(model) {
        $scope.selectedModel = model;
      };

      $scope.goToModifications = function(model) {
        $state.go('car-model', { brandId: brandId, modelId: model.id });
      };

      $scope.getYears = function(model) {
        if (!model.year_from) return '';
        return (model.year_from || '') + ' – ' + (model.year_to || 'н.в.');
      };
    }
  ])

  // Страница: Модификации модели
  .controller('CarModelController', ['$scope', '$stateParams', '$state', '$http',
    function($scope, $stateParams, $state, $http) {
      $scope.carBrand = null;
      $scope.carModel = null;
      $scope.modifications = [];
      $scope.loading = true;

      var brandId = $stateParams.brandId;
      var modelId = $stateParams.modelId;

      $http.get('/api/v1/car-brands').then(function(r) {
        $scope.carBrand = (r.data || []).find(function(b) { return b.id == brandId; });
      });

      $http.get('/api/v1/car-models', { params: { car_brand_id: brandId } }).then(function(r) {
        $scope.carModel = (r.data || []).find(function(m) { return m.id == modelId; });
      });

      $http.get('/api/v1/car-models/' + modelId + '/modifications').then(function(r) {
        $scope.modifications = r.data || [];
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      $scope.selectModification = function(mod) {
        $state.go('car-modification', { brandId: brandId, modelId: modelId, modId: mod.id });
      };
    }
  ])

  // Страница: Каталог запчастей по модификации
  .controller('CarModificationController', ['$scope', '$stateParams', '$state', '$http',
    function($scope, $stateParams, $state, $http) {
      $scope.carBrand = null;
      $scope.carModel = null;
      $scope.modification = null;
      $scope.products = [];
      $scope.categories = [];
      $scope.activeCategory = null;
      $scope.loading = true;

      var brandId = $stateParams.brandId;
      var modelId = $stateParams.modelId;
      var modId = $stateParams.modId;

      $http.get('/api/v1/car-brands').then(function(r) {
        $scope.carBrand = (r.data || []).find(function(b) { return b.id == brandId; });
      });

      $http.get('/api/v1/car-models', { params: { car_brand_id: brandId } }).then(function(r) {
        $scope.carModel = (r.data || []).find(function(m) { return m.id == modelId; });
      });

      $http.get('/api/v1/car-models/' + modelId + '/modifications').then(function(r) {
        $scope.modification = (r.data || []).find(function(m) { return m.id == modId; });
      });

      // Загружаем категории
      $http.get('/api/v1/categories').then(function(r) {
        $scope.categories = r.data || [];
      });

      // Загружаем запчасти для этой модели
      $http.get('/api/v1/products', { params: { car_model_id: modelId, page_size: 50 } }).then(function(r) {
        $scope.products = r.data.items || [];
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      $scope.getProductsByCategory = function(catId) {
        if (!catId) return $scope.products;
        return $scope.products.filter(function(p) {
          return p.category && p.category.id === catId;
        });
      };

      $scope.getCategoriesWithProducts = function() {
        var used = {};
        $scope.products.forEach(function(p) {
          if (p.category) used[p.category.id] = p.category;
        });
        return Object.values(used);
      };

      $scope.setCategory = function(catId) {
        $scope.activeCategory = catId;
      };

      $scope.getProductImage = function(p) {
        if (p.images && p.images.length > 0) {
          var pr = p.images.find(function(i) { return i.is_primary; });
          return (pr || p.images[0]).url;
        }
        return 'https://placehold.co/80x80/e8e8e8/666?text=Нет';
      };

      $scope.goToCatalog = function() {
        $state.go('catalog', { car_model_id: modelId });
      };
    }
  ]);
