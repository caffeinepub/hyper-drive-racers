import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Array "mo:core/Array";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    name : Text;
  };

  public type RacingProfile = {
    coins : Nat;
    unlockedCars : [Text];
    unlockedTracks : [Text];
    bestLapTimes : [(Text, Nat)];
  };

  let userProfiles = Map.empty<Principal, UserProfile>();
  let racingProfiles = Map.empty<Principal, RacingProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  func getOrCreateRacingProfile(user : Principal) : RacingProfile {
    switch (racingProfiles.get(user)) {
      case (?profile) { profile };
      case (null) {
        let defaultProfile : RacingProfile = {
          coins = 0;
          unlockedCars = ["rocket"];
          unlockedTracks = ["volcano"];
          bestLapTimes = [];
        };
        racingProfiles.add(user, defaultProfile);
        defaultProfile;
      };
    };
  };

  public query ({ caller }) func getProfile(user : Principal) : async RacingProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own racing profile");
    };
    getOrCreateRacingProfile(user);
  };

  public shared ({ caller }) func addCoins(to : Principal, coins : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add coins");
    };

    let profile = getOrCreateRacingProfile(to);
    let updatedProfile : RacingProfile = {
      coins = profile.coins + coins;
      unlockedCars = profile.unlockedCars;
      unlockedTracks = profile.unlockedTracks;
      bestLapTimes = profile.bestLapTimes;
    };
    racingProfiles.add(to, updatedProfile);
  };

  public shared ({ caller }) func saveRaceResult(track : Text, earnedCoins : Nat, lapTime : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save race results");
    };

    let profile = getOrCreateRacingProfile(caller);

    var updatedLapTimes : [(Text, Nat)] = [];
    var foundTrack = false;

    for ((t, time) in profile.bestLapTimes.vals()) {
      if (t == track) {
        foundTrack := true;
        if (lapTime < time) {
          updatedLapTimes := updatedLapTimes.concat([(track, lapTime)]);
        } else {
          updatedLapTimes := updatedLapTimes.concat([(track, time)]);
        };
      } else {
        updatedLapTimes := updatedLapTimes.concat([(t, time)]);
      };
    };

    if (not foundTrack) {
      updatedLapTimes := updatedLapTimes.concat([(track, lapTime)]);
    };

    let updatedProfile : RacingProfile = {
      coins = profile.coins + earnedCoins;
      unlockedCars = profile.unlockedCars;
      unlockedTracks = profile.unlockedTracks;
      bestLapTimes = updatedLapTimes;
    };

    racingProfiles.add(caller, updatedProfile);
  };

  public shared ({ caller }) func checkAndApplyUnlocks(newCars : [Text], newTracks : [Text]) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unlock items");
    };

    let profile = getOrCreateRacingProfile(caller);

    var updatedCars = profile.unlockedCars;
    for (car in newCars.vals()) {
      var found = false;
      for (existingCar in updatedCars.vals()) {
        if (existingCar == car) {
          found := true;
        };
      };
      if (not found) {
        updatedCars := updatedCars.concat([car]);
      };
    };

    var updatedTracks = profile.unlockedTracks;
    for (track in newTracks.vals()) {
      var found = false;
      for (existingTrack in updatedTracks.vals()) {
        if (existingTrack == track) {
          found := true;
        };
      };
      if (not found) {
        updatedTracks := updatedTracks.concat([track]);
      };
    };

    let updatedProfile : RacingProfile = {
      coins = profile.coins;
      unlockedCars = updatedCars;
      unlockedTracks = updatedTracks;
      bestLapTimes = profile.bestLapTimes;
    };

    racingProfiles.add(caller, updatedProfile);
  };
};
