angular.module('autoparts')
  .controller('HomeController', ['$scope', '$state', '$http',
    function($scope, $state, $http) {
      $scope.featuredProducts  = [];
      $scope.categories        = [];
      $scope.loading           = true;
      $scope.loadingBrands     = true;
      $scope.loadingPartBrands = true;
      $scope.heroSearch        = '';
      $scope.brandGroups       = [];
      $scope.partBrands        = [];
      $scope.totalProducts     = 0;

      var catIcons = {
        'sistema-smazki': 'fa-oil-can',
        'brake-system': 'fa-circle-notch',
        'air-system': 'fa-wind',
        'conditioning': 'fa-snowflake',
        'fuel-system': 'fa-gas-pump',
        'engine': 'fa-cogs',
        'suspension': 'fa-car-crash',
        'electrical': 'fa-bolt',
        'transmission': 'fa-exchange-alt',
        'cooling-system': 'fa-thermometer-half',
        'exhaust': 'fa-smog',
        'filters': 'fa-filter',
      };
      $scope.getCatIcon = function(slug) { return catIcons[slug] || 'fa-tools'; };

      $http.get('/api/v1/categories').then(function(r) { $scope.categories = r.data || []; });

      // Марки автомобилей
      $http.get('/api/v1/car-brands').then(function(resp) {
        var grouped = {};
        (resp.data || []).forEach(function(brand) {
          var letter = brand.name.charAt(0).toUpperCase();
          if (!grouped[letter]) grouped[letter] = [];
          grouped[letter].push(brand);
        });
        Object.keys(grouped).forEach(function(l) {
          grouped[l].sort(function(a, b) { return a.name.localeCompare(b.name); });
        });
        $scope.brandGroups = Object.keys(grouped).sort().map(function(l) {
          return { letter: l, brands: grouped[l] };
        });
        $scope.loadingBrands = false;
      }).catch(function() { $scope.loadingBrands = false; });

      // Производители запчастей (sorted A-Z)
      $http.get('/api/v1/brands').then(function(resp) {
        $scope.partBrands = (resp.data || [])
          .filter(function(b) { return b.is_active !== false; })
          .sort(function(a, b) { return a.name.localeCompare(b.name); });
        $scope.loadingPartBrands = false;
      }).catch(function() { $scope.loadingPartBrands = false; });

      $scope.scrollToLetter = function(letter) {
        var el = document.getElementById('brand-' + letter);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      $scope.goToBrand = function(brand) { $state.go('car-brand', { brandId: brand.id }); };
      $scope.goSearch  = function() {
        if ($scope.heroSearch.trim()) { $state.go('catalog', { search: $scope.heroSearch }); $scope.heroSearch = ''; }
      };

      // Переход в каталог с выбранным производителем
      $scope.goToBrandCatalog = function(brand) {
        $state.go('catalog', { brand: brand.id });
      };

      $http.get('/api/v1/products?page_size=8&sort=newest').then(function(resp) {
        $scope.featuredProducts = resp.data.items || [];
        $scope.totalProducts    = resp.data.total;
        $scope.loading          = false;
      }).catch(function() { $scope.loading = false; });

      $scope.getProductImage = function(product) {
        if (product.images && product.images.length > 0) {
          var p = product.images.find(function(i) { return i.is_primary; });
          return (p || product.images[0]).url;
        }
        return 'https://placehold.co/400x280/f5f5f5/999?text=Нет+фото';
      };
    }
  ]);
